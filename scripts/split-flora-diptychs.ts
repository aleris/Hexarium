import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

interface PlantPromptEntry {
  id: number;
  common_name: string;
  latin_name: string;
}

interface FlowerPromptsSpec {
  plants: PlantPromptEntry[];
}

interface SheetSpec {
  file: string;
  cols: number;
  plantIds: number[];
}

const ROOT = process.cwd();
const PROMPTS_PATH = path.join(ROOT, 'public/assets/aistudio/flower_prompts_00000264.json');
const DIPTYCH_DIR = path.join(ROOT, 'public/themes/botanical/diptychs');
const OUT_DIR = path.join(ROOT, 'public/themes/botanical/symbols');
const TARGET_SIZE = 440;
const INNER_FIT = 396;

const GENERATED_SHEETS: SheetSpec[] = [
  { file: 'src/assets/images/flora_sheet_one_1798225048097.jpg', cols: 5, plantIds: [1, 2, 3, 4, 5] },
  { file: 'src/assets/images/flora_sheet_two_1798225052492.jpg', cols: 5, plantIds: [6, 7, 8, 9, 10] },
  { file: 'src/assets/images/flora_sheet_three_1798225053837.jpg', cols: 5, plantIds: [11, 12, 13, 14, 15] },
  { file: 'src/assets/images/flora_sheet_four_1798225055007.jpg', cols: 5, plantIds: [16, 17, 18, 19, 20] },
  { file: 'src/assets/images/flora_sheet_five_1798225061312.jpg', cols: 5, plantIds: [21, 22, 23, 24, 25] },
  { file: 'src/assets/images/flora_sheet_six_1798225058667.jpg', cols: 6, plantIds: [26, 27, 28, 29, 30, 31] },
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getDimensions(filePath: string): { width: number; height: number } {
  const out = execFileSync('identify', ['-format', '%w %h', filePath], {
    encoding: 'utf8',
  }).trim();
  const [wStr, hStr] = out.split(/\s+/);
  return { width: Number(wStr), height: Number(hStr) };
}

/**
 * Finds exact white-space gutter coordinates (Y split between Top/Bottom rows,
 * and X splits between columns inside a given row band) by scanning grayscale pixel profiles
 * so no petal or leaf tip is ever clipped even if a specimen sits slightly off nominal grid centers.
 */
function findRowAndColGutters(
  imgPath: string,
  width: number,
  height: number,
  cols: number,
): { rowSplitY: number; topColBounds: Array<[number, number]>; bottomColBounds: Array<[number, number]> } {
  // Dump raw 8-bit grayscale bytes (width * height bytes)
  const grayBuf = execFileSync('convert', [imgPath, '-colorspace', 'Gray', '-depth', '8', 'GRAY:-'], {
    maxBuffer: width * height + 1024,
  });

  // 1. Find horizontal split Y between top row (flowers) and bottom row (leaves) in middle 38%..62%
  const yMin = Math.floor(height * 0.38);
  const yMax = Math.floor(height * 0.62);
  let bestY = Math.floor(height / 2);
  let bestInk = Infinity;
  for (let y = yMin; y <= yMax; y++) {
    let ink = 0;
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      if (grayBuf[rowOff + x] < 240) ink++;
    }
    // Prefer cleanest white line closest to center
    const centerPenalty = Math.abs(y - height * 0.5) * 0.01;
    if (ink + centerPenalty < bestInk) {
      bestInk = ink + centerPenalty;
      bestY = y;
    }
  }

  const findColsInBand = (y0: number, y1: number): Array<[number, number]> => {
    const colW = width / cols;
    const cuts: number[] = [0];
    for (let c = 1; c < cols; c++) {
      const nominal = Math.round(c * colW);
      const searchRad = Math.round(colW * 0.22);
      const xStart = Math.max(1, nominal - searchRad);
      const xEnd = Math.min(width - 2, nominal + searchRad);
      let bestX = nominal;
      let minInk = Infinity;
      for (let x = xStart; x <= xEnd; x++) {
        let ink = 0;
        for (let y = y0; y < y1; y++) {
          if (grayBuf[y * width + x] < 240) ink++;
        }
        const centerPenalty = Math.abs(x - nominal) * 0.01;
        if (ink + centerPenalty < minInk) {
          minInk = ink + centerPenalty;
          bestX = x;
        }
      }
      cuts.push(bestX);
    }
    cuts.push(width);
    const bounds: Array<[number, number]> = [];
    for (let c = 0; c < cols; c++) {
      bounds.push([cuts[c], cuts[c + 1]]);
    }
    return bounds;
  };

  return {
    rowSplitY: bestY,
    topColBounds: findColsInBand(0, bestY),
    bottomColBounds: findColsInBand(bestY, height),
  };
}

/**
 * Crops a cell, removes exterior near-white background via border flood-fill transparency
 * (keeping interior white petals enclosed by dark ink outlines intact!), trims cleanly,
 * and fits bottom-aligned inside a square transparent PNG.
 */
function cropAndExtractTransparentPng(
  srcPath: string,
  cropGeom: string,
  outPath: string,
  removeEnclosedWhite = false,
): void {
  const tmpRaw = `${outPath}.tmp.png`;
  try {
    const args = [
      srcPath,
      '-crop',
      cropGeom,
      '+repage',
      '-alpha',
      'set',
      '-bordercolor',
      'white',
      '-border',
      '4x4',
      '-fuzz',
      '10%',
      '-fill',
      'none',
      '-draw',
      'color 0,0 floodfill',
      '-shave',
      '4x4',
    ];
    if (removeEnclosedWhite) {
      // Clear tiny pure-white gaps enclosed by crossing stems/tendrils while keeping pale-tinted leaf markings intact
      args.push('-fuzz', '3%', '-transparent', 'white');
    }
    args.push(
      '-channel',
      'A',
      '-morphology',
      'Erode',
      'Disk:0.5',
      '+channel',
      tmpRaw,
    );
    execFileSync('convert', args);

    execFileSync('convert', [
      tmpRaw,
      '-trim',
      '+repage',
      '-resize',
      `${INNER_FIT}x${INNER_FIT}`,
      '-background',
      'none',
      '-gravity',
      'south',
      '-extent',
      `${TARGET_SIZE}x${TARGET_SIZE}`,
      `PNG32:${outPath}`,
    ]);
  } finally {
    if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
  }
}

function splitSinglePlantDiptychs(spec: FlowerPromptsSpec, onlyIds: Set<number> | null) {
  let processed = 0;
  for (const plant of spec.plants) {
    if (onlyIds && !onlyIds.has(plant.id)) continue;
    const idStr = String(plant.id).padStart(2, '0');
    const slug = slugify(plant.common_name);
    const diptychPath = path.join(DIPTYCH_DIR, `${idStr}_${slug}.png`);

    if (!fs.existsSync(diptychPath)) {
      throw new Error(`Missing diptych image: ${path.relative(ROOT, diptychPath)}`);
    }

    const { width, height } = getDimensions(diptychPath);
    const halfW = Math.floor(width / 2);

    const flowerOut = path.join(OUT_DIR, `${idStr}_flower.png`);
    const leafOut = path.join(OUT_DIR, `${idStr}_leaf.png`);

    cropAndExtractTransparentPng(diptychPath, `${halfW}x${height}+0+0`, flowerOut, false);
    cropAndExtractTransparentPng(diptychPath, `${width - halfW}x${height}+${halfW}+0`, leafOut, true);
    processed++;
    console.log(
      `[diptych] #${idStr} ${plant.common_name} (${width}x${height}, mid x=${halfW}) -> ${idStr}_flower.png + ${idStr}_leaf.png`,
    );
  }
  console.log(`Split ${processed} diptych(s) into ${processed * 2} transparent PNGs.`);
}

function splitGeneratedSheets(spec: FlowerPromptsSpec, onlyIds: Set<number> | null) {
  const byId = new Map(spec.plants.map((p) => [p.id, p]));
  let processed = 0;

  for (const sheet of GENERATED_SHEETS) {
    const absSheet = path.join(ROOT, sheet.file);
    if (!fs.existsSync(absSheet)) {
      throw new Error(`Missing botanical sheet: ${sheet.file}`);
    }
    const { width, height } = getDimensions(absSheet);
    const { rowSplitY, topColBounds, bottomColBounds } = findRowAndColGutters(
      absSheet,
      width,
      height,
      sheet.cols,
    );

    console.log(
      `[sheet] ${path.basename(sheet.file)} (${width}x${height}, splitY=${rowSplitY})`,
    );

    sheet.plantIds.forEach((plantId, colIdx) => {
      if (onlyIds && !onlyIds.has(plantId)) return;
      const plant = byId.get(plantId);
      const idStr = String(plantId).padStart(2, '0');
      const [tx0, tx1] = topColBounds[colIdx];
      const [bx0, bx1] = bottomColBounds[colIdx];

      const flowerOut = path.join(OUT_DIR, `${idStr}_flower.png`);
      const leafOut = path.join(OUT_DIR, `${idStr}_leaf.png`);

      cropAndExtractTransparentPng(absSheet, `${tx1 - tx0}x${rowSplitY}+${tx0}+0`, flowerOut, false);
      cropAndExtractTransparentPng(
        absSheet,
        `${bx1 - bx0}x${height - rowSplitY}+${bx0}+${rowSplitY}`,
        leafOut,
        true,
      );
      processed++;
      console.log(
        `  #${idStr} ${plant?.common_name ?? ''} -> ${idStr}_flower.png + ${idStr}_leaf.png`,
      );
    });
  }

  console.log(
    `Extracted ${processed} plants (${processed * 2} transparent PNGs) into ${path.relative(ROOT, OUT_DIR)}`,
  );
}

function main() {
  const spec: FlowerPromptsSpec = JSON.parse(fs.readFileSync(PROMPTS_PATH, 'utf8'));
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const args = process.argv.slice(2);
  const modeArg = args.find((a) => a.startsWith('--mode='))?.slice('--mode='.length) ?? 'sheets';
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

  if (modeArg === 'diptychs') {
    splitSinglePlantDiptychs(spec, onlyIds);
  } else {
    splitGeneratedSheets(spec, onlyIds);
  }
}

main();
