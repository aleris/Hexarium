import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

interface PlantPromptEntry {
  id: number;
  common_name: string;
  latin_name: string;
  category: string;
  flower_details: string;
  leaf_details: string;
}

interface FlowerPromptsSpec {
  metadata: {
    aspect_ratio: string;
    background: string;
    layout: string;
    prompt_template: string;
  };
  plants: PlantPromptEntry[];
}

const ROOT = process.cwd();
const PROMPTS_PATH = path.join(ROOT, 'public/assets/aistudio/flower_prompts_00000264.json');
const ANCHOR_PATH = path.join(ROOT, 'public/assets/aistudio/flowers_anchor_styles_image_11ed4253.png');
const OUT_DIR = path.join(ROOT, 'public/themes/botanical/diptychs');

const MODEL = process.env.FLORA_IMAGE_MODEL || 'gemini-3.1-flash-lite-image';
const CONCURRENCY = Math.max(1, Number(process.env.FLORA_CONCURRENCY || '4'));

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function interpolatePrompt(template: string, plant: PlantPromptEntry): string {
  return template
    .replace(/\{common_name\}/g, plant.common_name)
    .replace(/\{latin_name\}/g, plant.latin_name)
    .replace(/\{flower_details\}/g, plant.flower_details)
    .replace(/\{leaf_details\}/g, plant.leaf_details);
}

async function generateOne(
  ai: GoogleGenAI,
  anchorBase64: string,
  template: string,
  plant: PlantPromptEntry,
  force: boolean,
): Promise<string> {
  const idStr = String(plant.id).padStart(2, '0');
  const outFile = path.join(OUT_DIR, `${idStr}_${slugify(plant.common_name)}.png`);

  if (!force && fs.existsSync(outFile) && fs.statSync(outFile).size > 10_000) {
    console.log(`[skip] #${idStr} ${plant.common_name} (already exists)`);
    return outFile;
  }

  const prompt = interpolatePrompt(template, plant);
  const maxAttempts = 4;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: [
          {
            type: 'image',
            mime_type: 'image/png',
            data: anchorBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        response_format: {
          type: 'image',
          aspect_ratio: '16:9',
        },
        store: false,
      });

      const img = interaction.output_image;
      if (!img?.data) {
        throw new Error('No output_image returned by model');
      }

      const buf = Buffer.from(img.data, 'base64');
      fs.writeFileSync(outFile, buf);
      console.log(
        `[ok]   #${idStr} ${plant.common_name} (${plant.latin_name}) -> ${path.relative(ROOT, outFile)} (${Math.round(buf.length / 1024)} KB)`,
      );
      return outFile;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[retry ${attempt}/${maxAttempts}] #${idStr} ${plant.common_name}: ${msg}`);
      if (attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }

  throw new Error(`Failed to generate #${idStr} ${plant.common_name}`);
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY environment variable is required.');
  }

  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const onlyArg = args.find((a) => a.startsWith('--only='));
  const onlyIds = onlyArg
    ? new Set(
        onlyArg
          .slice('--only='.length)
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isFinite(n)),
      )
    : null;

  const spec: FlowerPromptsSpec = JSON.parse(fs.readFileSync(PROMPTS_PATH, 'utf8'));
  const anchorBase64 = fs.readFileSync(ANCHOR_PATH).toString('base64');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const targets = onlyIds
    ? spec.plants.filter((p) => onlyIds.has(p.id))
    : spec.plants;

  console.log(`Generating ${targets.length} botanical diptychs using ${MODEL} (concurrency=${CONCURRENCY})...`);

  const queue = [...targets];
  const failures: Array<{ id: number; name: string; error: string }> = [];

  const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length > 0) {
      const plant = queue.shift();
      if (!plant) break;
      try {
        await generateOne(ai, anchorBase64, spec.metadata.prompt_template, plant, force);
      } catch (err) {
        failures.push({
          id: plant.id,
          name: plant.common_name,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  });

  await Promise.all(workers);

  if (failures.length > 0) {
    console.error(`Completed with ${failures.length} failure(s):`, failures);
    process.exit(1);
  }
  console.log(`All ${targets.length} botanical diptychs ready in ${path.relative(ROOT, OUT_DIR)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
