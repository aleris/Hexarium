import { jsPDF } from 'jspdf';
import {
  HEX_EDGES_GEOMETRY,
  computeDealBreakdown,
  getFlatTopHexVertices,
  mirrorHexEdgesForBack,
  wrapWedgeLabel,
  type HexCard,
} from './deckMath';
import {
  CARD_BACK_BLEED_MM,
  PAPER_SPECS,
  TOKEN_BACK_BLEED_MM,
  buildPrintingInstructions,
  buildSheetPlan,
  buildTokenSheetLayout,
  computeHexBleedRadius,
  computeSharedHexSeams,
  isOuterVertexRayClear,
  mapFrontPointToBack,
  type BackFlipMode,
  type DuplexBlankVariant,
  type HexPlacementMm,
  type PaperSizeId,
  type PaperSpec,
  type PrintConfig,
  type SheetPlan,
  type TokenEmblem,
} from './printLayout';
import hexariumCoverArtUrl from '../assets/images/hexarium_floral_cover_1798108504592.jpg';
import {
  GAME_DIAGRAMS,
  type DiagramHexKind,
  type GameDiagramId,
} from './gameDiagrams';
import {
  ADDITIONAL_GAME_MODES,
  ALL_GAME_CATALOG,
  GAME_1_META,
  GAME_1_STEPS,
  GAME_1_VERIFICATION,
  GAME_2_CLOSING_STEPS,
  GAME_2_INTRO_STEPS,
  GAME_2_META,
  GAME_2_VERIFICATION,
  GAME_CREATOR_NAME,
  GAME_TAGLINE,
  RULEBOOK_PAGE_COUNT,
} from './rulesData';
import type { CardTheme } from '../themes';

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load symbol image: ${url}`));
    img.src = url;
  });
}

/**
 * Normalizes characters outside PDF WinAnsiEncoding (Windows-1252) so jsPDF's built-in
 * Helvetica/Times fonts never fall back to broken wide-spaced 16-bit glyph encoding.
 */
function sanitizePdfText(text: string): string {
  return text
    .replace(/\u2212/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=');
}

/**
 * Renders one hexagonal card face (Bloom front or mirrored parchment Foliage back)
 * onto a high-resolution offscreen canvas matching HexCardSvg geometry and dual edge labels.
 */
function renderCardToDataUrl(
  card: HexCard,
  theme: CardTheme,
  images: Map<number, HTMLImageElement>,
  config: PrintConfig,
  face: 'front' | 'back' = 'front',
  rotate180 = false,
): string {
  const isBack = face === 'back';
  const isBorderlessBack = isBack && config.forgivingBackBleed;
  const R = 360;
  const width = Math.round(2 * R); // 720px (~295 DPI at 62mm)
  const height = Math.round(Math.sqrt(3) * R); // 624px
  const cx = width / 2;
  const cy = height / 2;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const outerVerts = getFlatTopHexVertices(R, cx, cy);
  const innerR = R * 0.94;
  const innerVerts = getFlatTopHexVertices(innerR, cx, cy);
  const bleedDividerVerts = getFlatTopHexVertices(R * 0.89, cx, cy);
  const backInnerVerts = getFlatTopHexVertices(R * 0.91, cx, cy);

  const bgColor = isBack ? theme.cardBackBackground : theme.cardBackground;
  const dividerColor = isBack ? theme.cardBackWedgeDividerColor : theme.wedgeDividerColor;
  const edgeSymbols = isBack ? mirrorHexEdgesForBack(card.edges) : card.edges;

  // Fill outer hexagon
  ctx.save();
  if (rotate180) {
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI);
    ctx.translate(-cx, -cy);
  }
  ctx.beginPath();
  outerVerts.forEach((v, idx) => (idx === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.clip();

  // Inner subtle frame (omitted on borderless forgiving backs so up to 4 mm printer shift never clips a frame)
  if (!isBorderlessBack) {
    ctx.beginPath();
    innerVerts.forEach((v, idx) => (idx === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
    ctx.closePath();
    ctx.strokeStyle = isBack ? theme.cardBackBorderColor : dividerColor;
    ctx.lineWidth = isBack ? 4.2 : 3;
    ctx.stroke();

    if (isBack) {
      ctx.beginPath();
      backInnerVerts.forEach((v, idx) => (idx === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
      ctx.closePath();
      ctx.strokeStyle = theme.cardBackInnerStrokeColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  } else {
    // Gently inset borderless back artwork (94%) so up to 4 mm shift never clips leaves/labels or crosses honeycomb seams
    ctx.translate(cx, cy);
    ctx.scale(0.94, 0.94);
    ctx.translate(-cx, -cy);
  }

  // 1/6 radial wedge dividers
  if (config.showWedgeDividers) {
    ctx.save();
    ctx.strokeStyle = dividerColor;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 8]);
    for (const v of isBorderlessBack ? bleedDividerVerts : innerVerts) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(v.x, v.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw the 6 illustrations & unified dual Common (left) + italic Latin (right) wedge labels
  const imageSize = R * 0.54;
  const imageDist = R * 0.545;
  const sqrt3 = Math.sqrt(3);
  const sqrt3Half = sqrt3 / 2;
  const labelStartR = R * 0.888;
  const labelBaselineOffset = R * 0.0335;

  const leftLabelX = -0.5 * labelStartR + sqrt3Half * labelBaselineOffset;
  const leftLabelY = sqrt3Half * labelStartR + 0.5 * labelBaselineOffset;
  const rightLabelX = 0.5 * labelStartR - sqrt3Half * labelBaselineOffset;
  const rightLabelY = sqrt3Half * labelStartR + 0.5 * labelBaselineOffset;

  const labelFontPx = R * 0.031;
  const labelLineHeightPx = R * 0.036;
  const labelLine2InsetPx = labelLineHeightPx / sqrt3;
  const labelColor = isBack ? '#524B41' : '#57514A';

  for (const edge of HEX_EDGES_GEOMETRY) {
    const symbolId = edgeSymbols[edge.edgeIndex];
    const img = images.get(symbolId);
    const symbol = theme.symbols[symbolId];
    if (!img) continue;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + edge.vStartUnit.x * innerR, cy + edge.vStartUnit.y * innerR);
    ctx.lineTo(cx + edge.vEndUnit.x * innerR, cy + edge.vEndUnit.y * innerR);
    ctx.closePath();
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate((edge.imageRotationDeg * Math.PI) / 180);
    ctx.drawImage(img, -imageSize / 2, imageDist - imageSize / 2, imageSize, imageSize);

    if (symbol) {
      const commonLines = wrapWedgeLabel(symbol.name);
      const latinLines = wrapWedgeLabel(symbol.latinName);

      // Left dashed divider: Common name (Plus Jakarta Sans 400 upright, wraps into corner)
      ctx.save();
      ctx.translate(leftLabelX, leftLabelY);
      ctx.rotate((-60 * Math.PI) / 180);
      ctx.font = `400 ${labelFontPx.toFixed(2)}px "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillStyle = labelColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      commonLines.forEach((line, lineIdx) => {
        ctx.fillText(line, lineIdx * labelLine2InsetPx, lineIdx * labelLineHeightPx);
      });
      ctx.restore();

      // Right dashed divider: Latin scientific name (exact same font/weight/size, italic)
      ctx.save();
      ctx.translate(rightLabelX, rightLabelY);
      ctx.rotate((60 * Math.PI) / 180);
      ctx.font = `italic 400 ${labelFontPx.toFixed(2)}px "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillStyle = labelColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      latinLines.forEach((line, lineIdx) => {
        ctx.fillText(line, -lineIdx * labelLine2InsetPx, lineIdx * labelLineHeightPx);
      });
      ctx.restore();
    }

    ctx.restore();
  }

  // Central dashed hexagon hub
  const centerVerts = getFlatTopHexVertices(R * 0.14, cx, cy);
  ctx.save();
  ctx.beginPath();
  centerVerts.forEach((v, idx) => (idx === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.strokeStyle = dividerColor;
  ctx.lineWidth = 3.2;
  ctx.setLineDash([8, 8]);
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  ctx.restore();
  return canvas.toDataURL('image/png');
}

function drawVectorHexOutline(
  doc: jsPDF,
  cx: number,
  cy: number,
  radius: number,
  borderColorHex: string,
  showCutTicks: boolean,
  activeSlots: readonly HexPlacementMm[],
  slotIndex: number,
) {
  // Inner-aligned vector border matching HexCardSvg (1.8% of circumradius):
  // Outer edges stay 1x width inside the hex boundary, while touching honeycomb seams
  // naturally combine to 2x width so cutting down the center seam leaves a full 1x border on every side.
  const borderWidthMm = radius * 0.018;
  const insetRadius = radius - borderWidthMm / Math.sqrt(3);
  const insetVerts = getFlatTopHexVertices(insetRadius, cx, cy);
  const [br, bg, bb] = hexToRgb(borderColorHex);
  doc.setDrawColor(br, bg, bb);
  doc.setLineWidth(borderWidthMm);
  doc.setLineJoin('miter');
  drawVectorPolygon(doc, insetVerts, 'S');
  doc.setLineJoin('round');

  if (showCutTicks) {
    const outerVerts = getFlatTopHexVertices(radius, cx, cy);
    doc.setDrawColor(168, 162, 158);
    doc.setLineWidth(0.16);
    const tickLen = 1.6;
    for (const v of outerVerts) {
      const dx = v.x - cx;
      const dy = v.y - cy;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      if (!isOuterVertexRayClear(v, ux, uy, activeSlots, slotIndex)) {
        continue;
      }
      doc.line(v.x + ux * 0.6, v.y + uy * 0.6, v.x + ux * (0.6 + tickLen), v.y + uy * (0.6 + tickLen));
    }
  }
}

function drawSharedSeamCutGuides(
  doc: jsPDF,
  activeSlots: readonly HexPlacementMm[],
  isBack: boolean,
) {
  const seams = computeSharedHexSeams(activeSlots);
  if (seams.length === 0) return;
  const [sr, sg, sb] = hexToRgb(isBack ? '#E3DAC8' : '#D6D1C7');
  doc.setDrawColor(sr, sg, sb);
  doc.setLineWidth(0.11);
  doc.setLineDashPattern([1.3, 0.95], 0);
  for (const seam of seams) {
    doc.line(seam.x1, seam.y1, seam.x2, seam.y2);
  }
  doc.setLineDashPattern([], 0);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function drawVectorPolygon(
  doc: jsPDF,
  verts: Array<{ x: number; y: number }>,
  style: 'F' | 'S' | 'FD',
) {
  if (verts.length < 3) return;
  const segments: Array<[number, number]> = [];
  for (let i = 1; i < verts.length; i++) {
    segments.push([verts[i].x - verts[i - 1].x, verts[i].y - verts[i - 1].y]);
  }
  doc.lines(segments, verts[0].x, verts[0].y, [1, 1], style, true);
}

function drawVectorTokenEmblem(
  doc: jsPDF,
  emblem: TokenEmblem,
  cx: number,
  cy: number,
  r: number,
  colorHex: string,
  fillHex: string,
  rotate180 = false,
) {
  const [cr, cg, cb] = hexToRgb(colorHex);
  doc.setFillColor(cr, cg, cb);

  if (emblem === 'clover') {
    const d = r * 0.22;
    const pr = r * 0.19;
    doc.circle(cx, cy - d, pr, 'F');
    doc.circle(cx, cy + d, pr, 'F');
    doc.circle(cx - d, cy, pr, 'F');
    doc.circle(cx + d, cy, pr, 'F');
    doc.circle(cx, cy, pr * 0.55, 'F');
  } else if (emblem === 'sun') {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 12; i++) {
      const rad = i % 2 === 0 ? r * 0.44 : r * 0.2;
      const angle = ((i * 30 - 90) * Math.PI) / 180;
      pts.push({ x: cx + Math.cos(angle) * rad, y: cy + Math.sin(angle) * rad });
    }
    drawVectorPolygon(doc, pts, 'F');
  } else if (emblem === 'diamond') {
    const rx = r * 0.36;
    const ry = r * 0.44;
    drawVectorPolygon(
      doc,
      [
        { x: cx, y: cy - ry },
        { x: cx + rx, y: cy },
        { x: cx, y: cy + ry },
        { x: cx - rx, y: cy },
      ],
      'F',
    );
    const [fr, fg, fb] = hexToRgb(fillHex);
    doc.setFillColor(fr, fg, fb);
    doc.circle(cx, cy, r * 0.12, 'F');
  } else if (emblem === 'acorn') {
    // Cap + stem + pointed acorn nut (vertically flipped around cy when rotated 180°)
    const dir = rotate180 ? -1 : 1;
    const capY = rotate180 ? cy + r * 0.06 : cy - r * 0.28;
    const stemY = rotate180 ? cy + r * 0.24 : cy - r * 0.42;
    doc.roundedRect(cx - r * 0.34, capY, r * 0.68, r * 0.22, r * 0.08, r * 0.08, 'F');
    doc.rect(cx - r * 0.05, stemY, r * 0.1, r * 0.18, 'F');
    drawVectorPolygon(
      doc,
      [
        { x: cx - r * 0.27, y: cy - dir * r * 0.03 },
        { x: cx + r * 0.27, y: cy - dir * r * 0.03 },
        { x: cx + r * 0.24, y: cy + dir * r * 0.22 },
        { x: cx, y: cy + dir * r * 0.42 },
        { x: cx - r * 0.24, y: cy + dir * r * 0.22 },
      ],
      'F',
    );
  }
}

function imageToJpegDataUrl(img: HTMLImageElement, maxWidth = 1400): string {
  const scale = Math.min(1, maxWidth / Math.max(1, img.width));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = '#FCFBF7';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * Draws a crisp tabletop players silhouette icon in a size × size mm box at (x, y).
 */
function drawPdfPlayersIcon(
  doc: jsPDF,
  x: number,
  y: number,
  size: number,
  colorRgb: [number, number, number] = [23, 59, 43],
) {
  const [r, g, b] = colorRgb;
  doc.setFillColor(r, g, b);
  doc.setDrawColor(r, g, b);

  // Primary player (left)
  doc.circle(x + size * 0.36, y + size * 0.28, size * 0.17, 'F');
  drawVectorPolygon(
    doc,
    [
      { x: x + size * 0.08, y: y + size * 0.88 },
      { x: x + size * 0.12, y: y + size * 0.62 },
      { x: x + size * 0.24, y: y + size * 0.53 },
      { x: x + size * 0.48, y: y + size * 0.53 },
      { x: x + size * 0.6, y: y + size * 0.62 },
      { x: x + size * 0.64, y: y + size * 0.88 },
    ],
    'F',
  );

  // Secondary player (right)
  doc.circle(x + size * 0.72, y + size * 0.34, size * 0.135, 'F');
  drawVectorPolygon(
    doc,
    [
      { x: x + size * 0.63, y: y + size * 0.88 },
      { x: x + size * 0.63, y: y + size * 0.59 },
      { x: x + size * 0.78, y: y + size * 0.57 },
      { x: x + size * 0.9, y: y + size * 0.65 },
      { x: x + size * 0.93, y: y + size * 0.88 },
    ],
    'F',
  );
}

/**
 * Draws a crisp tabletop clock icon in a size × size mm box at (x, y).
 */
function drawPdfClockIcon(
  doc: jsPDF,
  x: number,
  y: number,
  size: number,
  colorRgb: [number, number, number] = [23, 59, 43],
) {
  const [r, g, b] = colorRgb;
  const cx = x + size * 0.5;
  const cy = y + size * 0.5;
  const rad = size * 0.43;

  doc.setDrawColor(r, g, b);
  doc.setLineWidth(Math.max(0.22, size * 0.11));
  doc.circle(cx, cy, rad, 'S');
  doc.line(cx, cy, cx, cy - rad * 0.58);
  doc.line(cx, cy, cx + rad * 0.48, cy + rad * 0.18);
}

/**
 * Draws the shared warm-cream background and double botanical border used on both
 * the keepable Cover Page and its blank duplex reverse side.
 */
function drawCoverFrame(doc: jsPDF, paper: PaperSpec) {
  const paperW = paper.widthMm;
  const paperH = paper.heightMm;

  // Warm archival botanical cream fill across the entire page
  doc.setFillColor(252, 251, 247);
  doc.rect(0, 0, paperW, paperH, 'F');

  // Double-line botanical border
  const outerM = 10;
  const innerM = 12.2;
  doc.setDrawColor(214, 209, 196);
  doc.setLineWidth(0.35);
  doc.rect(outerM, outerM, paperW - outerM * 2, paperH - outerM * 2, 'S');

  doc.setDrawColor(23, 59, 43);
  doc.setLineWidth(0.22);
  doc.rect(innerM, innerM, paperW - innerM * 2, paperH - innerM * 2, 'S');
}

function drawPrintGuidePage(
  doc: jsPDF,
  paper: PaperSpec,
  plan: SheetPlan,
  config: PrintConfig,
  deckCount: number,
) {
  const guide = buildPrintingInstructions(plan, config, deckCount);
  const paperW = paper.widthMm;
  const paperH = paper.heightMm;
  const margin = 14;
  const contentW = paperW - margin * 2;
  const isLetter = config.paperSize === 'letter';

  // Top Header
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(120, 113, 108);
  doc.text('REFERENCE SHEET  ·  OPTIONAL TO PRINT', margin, 17);

  doc.setFont('times', 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(23, 59, 43);
  doc.text(guide.heading, margin, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text(guide.modeBadge, paperW - margin, 24, { align: 'right' });

  doc.setDrawColor(214, 209, 196);
  doc.setLineWidth(0.35);
  doc.line(margin, 28, paperW - margin, 28);

  // Printer settings bar
  const barY = 33;
  const barH = 9.5;
  doc.setFillColor(247, 245, 240);
  doc.setDrawColor(23, 59, 43);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, barY, contentW, barH, 1.4, 1.4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(23, 59, 43);
  doc.text(guide.quickSettings, margin + 3.5, barY + 6);

  // Section 1: Step-by-Step Printing Order
  let y = barY + barH + (isLetter ? 8.5 : 10);
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(28, 25, 23);
  doc.text('1. Step-by-Step Printing Order', margin, y);
  y += 6.2;

  const stepFont = isLetter ? 8.4 : 8.8;
  const stepLineH = isLetter ? 4.0 : 4.3;
  const stepGap = isLetter ? 2.4 : 3.0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(stepFont);
  doc.setTextColor(41, 37, 36);

  guide.steps.forEach((step, idx) => {
    const lines = doc.splitTextToSize(`${idx + 1}. ${step.lead} ${step.body}`, contentW);
    doc.text(lines, margin, y);
    y += lines.length * stepLineH + stepGap;
  });

  // Section 2: Cutting, Card Stock & Game Tokens Guide
  y += isLetter ? 4 : 6;
  const pad = 4.5;
  const innerW = contentW - pad * 2;
  const noteFont = isLetter ? 8.1 : 8.5;
  const noteLineH = isLetter ? 3.8 : 4.1;
  const noteGap = isLetter ? 2.2 : 2.6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(noteFont);
  const preparedNotes = guide.cuttingAndTokensNotes.map((n) =>
    doc.splitTextToSize(`• ${n.lead} ${n.body}`, innerW),
  );
  const notesTextH = preparedNotes.reduce((sum, lines) => sum + lines.length * noteLineH + noteGap, 0);
  const boxH = 11.5 + notesTextH + pad;

  doc.setFillColor(247, 245, 240);
  doc.setDrawColor(214, 209, 196);
  doc.setLineWidth(0.28);
  doc.roundedRect(margin, y, contentW, boxH, 1.8, 1.8, 'FD');

  let boxY = y + 7;
  doc.setFont('times', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(23, 59, 43);
  doc.text('2. Cutting, Card Stock & Game Tokens Guide', margin + pad, boxY);
  boxY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(noteFont);
  doc.setTextColor(45, 42, 38);
  for (const lines of preparedNotes) {
    doc.text(lines, margin + pad, boxY);
    boxY += lines.length * noteLineH + noteGap;
  }

  // Quiet bottom footer
  doc.setDrawColor(231, 229, 228);
  doc.setLineWidth(0.25);
  doc.line(margin, paperH - 13, paperW - margin, paperH - 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 113, 108);
  doc.text(guide.sheetSummary, margin, paperH - 8.5);
  doc.text(`Page 1 of ${plan.totalPages}`, paperW - margin, paperH - 8.5, { align: 'right' });
}

function drawCoverPage(
  doc: jsPDF,
  paper: PaperSpec,
  config: PrintConfig,
  deckCount: number,
  coverImage: HTMLImageElement | null,
) {
  const paperW = paper.widthMm;
  const paperH = paper.heightMm;
  const isLetter = config.paperSize === 'letter';
  const innerM = 12.2;
  const centerX = paperW / 2;

  // Archival cream background + double botanical border
  drawCoverFrame(doc, paper);

  // Top Title Lockup
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(120, 113, 108);
  doc.text(
    `${deckCount} DOUBLE-SIDED HEX CARDS  ·  12 GAME MODES`,
    centerX,
    isLetter ? 20.0 : 21.0,
    { align: 'center' },
  );

  doc.setFont('times', 'bold');
  doc.setFontSize(isLetter ? 30.5 : 33);
  doc.setTextColor(23, 59, 43);
  doc.text('H E X A R I U M', centerX, isLetter ? 32.5 : 34.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.0);
  doc.setTextColor(87, 83, 78);
  doc.text(GAME_TAGLINE, centerX, isLetter ? 38.2 : 40.8, { align: 'center' });

  // Thin gold-ochre geometric divider with center diamond
  const ruleY = isLetter ? 41.8 : 44.6;
  const ruleHalfW = 46;
  doc.setDrawColor(196, 132, 29);
  doc.setLineWidth(0.28);
  doc.line(centerX - ruleHalfW, ruleY, centerX - 3.2, ruleY);
  doc.line(centerX + 3.2, ruleY, centerX + ruleHalfW, ruleY);
  drawVectorPolygon(
    doc,
    [
      { x: centerX, y: ruleY - 1.5 },
      { x: centerX + 1.5, y: ruleY },
      { x: centerX, y: ruleY + 1.5 },
      { x: centerX - 1.5, y: ruleY },
    ],
    'S',
  );

  // Centerpiece Floral Hexarium Illustration (4:3)
  const artW = isLetter ? 104 : 118;
  const artH = artW * 0.75;
  const artX = (paperW - artW) / 2;
  const artY = isLetter ? 44.2 : 47.2;

  if (coverImage) {
    const coverDataUrl = imageToJpegDataUrl(coverImage, 1500);
    doc.addImage(coverDataUrl, 'JPEG', artX, artY, artW, artH, undefined, 'FAST');
  }

  // Overall Tabletop Specs Strip (with Players & Clock icons)
  const specY = artY + artH + (isLetter ? 4.8 : 5.6);
  const specIconSize = 2.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.0);
  const playersTxt = '1–6 Players';
  const timeTxt = '10–30 min';
  const deckTxt = `${deckCount} Double-Sided Cards & 88 Tokens`;
  const playersW = doc.getTextWidth(playersTxt);
  const timeW = doc.getTextWidth(timeTxt);
  const deckW = doc.getTextWidth(deckTxt);
  const gap = 8.0;
  const totalSpecW = specIconSize + 1.5 + playersW + gap + specIconSize + 1.5 + timeW + gap + deckW;
  let sx = centerX - totalSpecW / 2;

  drawPdfPlayersIcon(doc, sx, specY - 2.3, specIconSize);
  doc.setTextColor(28, 25, 23);
  doc.text(playersTxt, sx + specIconSize + 1.5, specY);
  sx += specIconSize + 1.5 + playersW + gap / 2;

  doc.setTextColor(180, 174, 166);
  doc.text('·', sx, specY, { align: 'center' });
  sx += gap / 2;

  drawPdfClockIcon(doc, sx, specY - 2.3, specIconSize);
  doc.setTextColor(28, 25, 23);
  doc.text(timeTxt, sx + specIconSize + 1.5, specY);
  sx += specIconSize + 1.5 + timeW + gap / 2;

  doc.setTextColor(180, 174, 166);
  doc.text('·', sx, specY, { align: 'center' });
  sx += gap / 2;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(87, 83, 78);
  doc.text(deckTxt, sx, specY);

  // 12-Game Directory Panel (2 Columns × 6 Rows)
  const boxX = innerM + 6.5;
  const boxW = paperW - (innerM + 6.5) * 2;
  const padX = 5.0;
  const panelY = specY + (isLetter ? 4.8 : 5.6);
  const rowH = isLetter ? 13.6 : 14.8;
  const headerH = 10.6;
  const panelH = headerH + rowH * 6 + 3.4;

  doc.setFillColor(245, 241, 231);
  doc.setDrawColor(214, 209, 196);
  doc.setLineWidth(0.3);
  doc.roundedRect(boxX, panelY, boxW, panelH, 1.8, 1.8, 'FD');

  // Panel Header
  const headerBaselineY = panelY + 5.8;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.0);
  doc.setTextColor(23, 59, 43);
  doc.text('Included Game Modes (12)', boxX + padX, headerBaselineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(120, 113, 108);
  doc.text('01–08 Classic Bloom  ·  09–12 Botanical Foliage', boxX + boxW - padX, headerBaselineY, {
    align: 'right',
  });

  doc.setDrawColor(214, 209, 196);
  doc.setLineWidth(0.24);
  doc.line(boxX + padX, panelY + 8.0, boxX + boxW - padX, panelY + 8.0);

  // 2 Columns × 6 Rows for all 12 games
  const colGap = 6.5;
  const colW = (boxW - padX * 2 - colGap) / 2;
  const smallIcon = 2.15;

  ALL_GAME_CATALOG.forEach((game, idx) => {
    const col = idx < 6 ? 0 : 1;
    const row = idx % 6;
    const gx = boxX + padX + col * (colW + colGap);
    const gy = panelY + headerH + row * rowH + 2.6;

    // Subtle row separator under rows 0..4
    if (row < 5) {
      doc.setDrawColor(228, 223, 211);
      doc.setLineWidth(0.15);
      doc.line(gx, gy + rowH - 3.6, gx + colW, gy + rowH - 3.6);
    }

    // Number + Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    if (game.edition === 'botanical') {
      doc.setTextColor(154, 99, 18);
    } else {
      doc.setTextColor(23, 59, 43);
    }
    doc.text(game.number, gx, gy);

    doc.setFont('times', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(28, 25, 23);
    doc.text(game.title, gx + 5.2, gy);

    // Second line: [PlayersIcon] players   [ClockIcon] estimatedTime
    const metaY = gy + 4.2;
    let mx = gx + 5.2;
    drawPdfPlayersIcon(doc, mx, metaY - 1.75, smallIcon);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(87, 83, 78);
    doc.text(game.players, mx + smallIcon + 1.0, metaY);
    mx += smallIcon + 1.0 + doc.getTextWidth(game.players) + 3.8;

    drawPdfClockIcon(doc, mx, metaY - 1.75, smallIcon);
    doc.text(game.estimatedTime, mx + smallIcon + 1.0, metaY);
  });

  // Creator attribution centered below directory panel
  const creditY = Math.min(paperH - innerM - 5.5, panelY + panelH + (isLetter ? 8.2 : 10.2));
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(120, 113, 108);
  const byPrefix = 'A game by ';
  const byPrefixW = doc.getTextWidth(byPrefix);
  doc.setFont('times', 'bold');
  doc.setFontSize(10.2);
  const nameW = doc.getTextWidth(GAME_CREATOR_NAME);
  const totalCreditW = byPrefixW + nameW;
  const creditStartX = centerX - totalCreditW / 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(120, 113, 108);
  doc.text(byPrefix, creditStartX, creditY);

  doc.setFont('times', 'bold');
  doc.setFontSize(10.2);
  doc.setTextColor(23, 59, 43);
  doc.text(GAME_CREATOR_NAME, creditStartX + byPrefixW, creditY);
}

function drawDuplexBlankPage(doc: jsPDF, paper: PaperSpec, variant: DuplexBlankVariant) {
  if (variant === 'cover-back') {
    // Exact same warm cream background and double botanical border as Cover Page, zero text inside
    drawCoverFrame(doc, paper);
  }
  // 'plain' leaves the sheet completely blank white
}

function appendTokensSheetPage(
  doc: jsPDF,
  paper: PaperSpec,
  marginMm: number,
  showCutMarks: boolean,
  addNewPage: boolean,
  mirrored = false,
  backFlipMode: BackFlipMode = 'long-edge',
  forgivingBackBleed = false,
) {
  if (addNewPage) doc.addPage();
  const layout = buildTokenSheetLayout(paper, marginMm);
  const isShortEdgeBack = mirrored && backFlipMode === 'short-edge';
  const useBleed = mirrored && forgivingBackBleed;

  // Subtle sheet header
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 113, 108);
  doc.text(
    mirrored
      ? isShortEdgeBack
        ? 'Hexarium · Game Tokens Backs (180° Flipped · 88 Hex Tokens)'
        : 'Hexarium · Game Tokens Backs (88 Hex Tokens)'
      : 'Hexarium · Game Tokens Sheet (88 Hex Tokens)',
    marginMm,
    7.2,
  );

  // Section headers (front sheet only so backs stay clean around cut seams)
  if (!mirrored) {
    for (const h of layout.headers) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(28, 25, 23);
      doc.text(h.title, h.x, h.y);
      if (h.subtitle) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(120, 113, 108);
        doc.text(h.subtitle, paper.widthMm - h.x, h.y, { align: 'right' });
      }
    }
  }

  // Draw all 88 hexagonal tokens in crisp vector geometry (mapped for short-edge or long-edge back alignment)
  for (const t of layout.tokens) {
    const mapped = mirrored
      ? mapFrontPointToBack(t.cx, t.cy, paper, backFlipMode)
      : { cx: t.cx, cy: t.cy, rotate180: false };
    const { cx, cy, rotate180 } = mapped;
    const fillRadius = useBleed
      ? computeHexBleedRadius(t.radius, TOKEN_BACK_BLEED_MM)
      : t.radius;
    const outer = getFlatTopHexVertices(fillRadius, cx, cy);
    const inner = getFlatTopHexVertices(t.radius * 0.84, cx, cy);

    const [fr, fg, fb] = hexToRgb(t.fillColor);
    doc.setFillColor(fr, fg, fb);
    if (useBleed) {
      drawVectorPolygon(doc, outer, 'F');
    } else {
      doc.setDrawColor(42, 49, 45);
      doc.setLineWidth(0.24);
      drawVectorPolygon(doc, outer, 'FD');

      const [br, bg, bb] = hexToRgb(t.innerBorderColor);
      doc.setDrawColor(br, bg, bb);
      doc.setLineWidth(0.28);
      drawVectorPolygon(doc, inner, 'S');
    }

    if (t.emblem !== 'none') {
      drawVectorTokenEmblem(doc, t.emblem, cx, cy, t.radius, t.textColor, t.fillColor, rotate180);
    }

    const [tr, tg, tb] = hexToRgb(t.textColor);
    doc.setTextColor(tr, tg, tb);
    if (t.label) {
      doc.setFont('times', 'bold');
      const labelFontPt = t.category === 'special' ? t.radius * 0.68 : t.radius * 1.48;
      doc.setFontSize(labelFontPt);
      const yOffset = t.sublabel
        ? -(t.category === 'special' ? t.radius * 0.11 : t.radius * 0.08)
        : 0.2;
      if (rotate180) {
        const textW = doc.getTextWidth(t.label);
        const capHalfMm = labelFontPt * 0.35278 * 0.35;
        doc.text(t.label, cx + textW / 2, cy - yOffset - capHalfMm, {
          align: 'left',
          baseline: 'alphabetic',
          angle: 180,
        });
      } else {
        doc.text(t.label, cx, cy + yOffset, { align: 'center', baseline: 'middle' });
      }
    }
    if (t.sublabel) {
      doc.setFont('helvetica', 'bold');
      const subFontPt = t.category === 'special' ? t.radius * 0.46 : t.radius * 0.56;
      doc.setFontSize(subFontPt);
      const subOffset = t.category === 'special' ? t.radius * 0.25 : t.radius * 0.34;
      if (rotate180) {
        const textW = doc.getTextWidth(t.sublabel);
        const capHalfMm = subFontPt * 0.35278 * 0.35;
        doc.text(t.sublabel, cx + textW / 2, cy - subOffset - capHalfMm, {
          align: 'left',
          baseline: 'alphabetic',
          angle: 180,
        });
      } else {
        doc.text(t.sublabel, cx, cy + subOffset, { align: 'center', baseline: 'middle' });
      }
    }

    if (showCutMarks && !useBleed) {
      doc.setDrawColor(168, 162, 158);
      doc.setLineWidth(0.14);
      for (const v of outer) {
        const dx = v.x - cx;
        const dy = v.y - cy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        doc.line(v.x + ux * 0.35, v.y + uy * 0.35, v.x + ux * 1.1, v.y + uy * 1.1);
      }
    }
  }
}

function drawRulebookHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  pageLabel: string,
  paperW: number,
  margin: number,
) {
  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(23, 59, 43);
  doc.text(title, margin, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 96, 90);
  doc.text(subtitle, margin, 25.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text(pageLabel, paperW - margin, 20, { align: 'right' });

  doc.setDrawColor(214, 209, 196);
  doc.setLineWidth(0.35);
  doc.line(margin, 29, paperW - margin, 29);
}

function drawRulebookFooter(
  doc: jsPDF,
  paperW: number,
  paperH: number,
  margin: number,
) {
  doc.setDrawColor(231, 229, 228);
  doc.setLineWidth(0.25);
  doc.line(margin, paperH - 13, paperW - margin, paperH - 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(130, 125, 118);
  doc.text(`Hexarium · ${GAME_TAGLINE}`, margin, paperH - 8.5);
}

const PDF_DIAGRAM_HEX_STYLE: Record<
  DiagramHexKind,
  { fill: string; stroke: string; strokeWidth: number; dashed?: boolean; textColor: string }
> = {
  card: { fill: '#F5F1E7', stroke: '#3B443E', strokeWidth: 0.34, textColor: '#1C1917' },
  foliage: { fill: '#E5DAC4', stroke: '#7A6E5B', strokeWidth: 0.36, textColor: '#4B4234' },
  active: { fill: '#DCECE2', stroke: '#173B2B', strokeWidth: 0.48, textColor: '#173B2B' },
  terracottaCard: { fill: '#F7E7E0', stroke: '#B44B2F', strokeWidth: 0.44, textColor: '#8B2E2B' },
  empty: { fill: '#FAF8F4', stroke: '#8C857B', strokeWidth: 0.32, dashed: true, textColor: '#78716C' },
  emptyAlert: { fill: '#FDF1ED', stroke: '#B44B2F', strokeWidth: 0.4, dashed: true, textColor: '#B44B2F' },
  decay: { fill: '#6E6962', stroke: '#44403C', strokeWidth: 0.34, textColor: '#F5F1E7' },
  ring0: { fill: '#CBE2D4', stroke: '#173B2B', strokeWidth: 0.38, textColor: '#173B2B' },
  ring1: { fill: '#F5F1E7', stroke: '#44403C', strokeWidth: 0.28, textColor: '#44403C' },
  ring2: { fill: '#FAF8F4', stroke: '#9C9488', strokeWidth: 0.25, dashed: true, textColor: '#78716C' },
};

function drawVectorGameDiagram(
  doc: jsPDF,
  gameId: GameDiagramId,
  boxX: number,
  boxY: number,
  boxW: number,
): number {
  const spec = GAME_DIAGRAMS[gameId];
  const scale = boxW / spec.width;
  const boxH = spec.height * scale;
  const sx = (v: number) => boxX + v * scale;
  const sy = (v: number) => boxY + v * scale;
  const ptPerMm = 2.83465;

  // Frame background
  doc.setFillColor(244, 241, 234);
  doc.setDrawColor(228, 223, 211);
  doc.setLineWidth(0.28);
  doc.roundedRect(boxX, boxY, boxW, boxH, 1.6, 1.6, 'FD');

  // Optional vertical panel dividers
  if (spec.dividers) {
    doc.setDrawColor(221, 215, 201);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([0.9, 0.9], 0);
    for (const d of spec.dividers) {
      doc.line(sx(d.x1), sy(d.y1), sx(d.x2), sy(d.y2));
    }
    doc.setLineDashPattern([], 0);
  }

  // Hexagonal tiles
  for (const hex of spec.hexes) {
    const st = PDF_DIAGRAM_HEX_STYLE[hex.kind];
    const rMm = hex.r * scale;
    const cxMm = sx(hex.cx);
    const cyMm = sy(hex.cy);
    const outer = getFlatTopHexVertices(rMm, cxMm, cyMm);

    const [fr, fg, fb] = hexToRgb(st.fill);
    const [sr, sg, sb] = hexToRgb(st.stroke);
    doc.setFillColor(fr, fg, fb);
    doc.setDrawColor(sr, sg, sb);
    doc.setLineWidth(st.strokeWidth);
    if (st.dashed) doc.setLineDashPattern([0.85, 0.7], 0);
    drawVectorPolygon(doc, outer, 'FD');
    if (st.dashed) doc.setLineDashPattern([], 0);

    if (hex.kind === 'decay') {
      const inner = getFlatTopHexVertices(rMm * 0.85, cxMm, cyMm);
      doc.setDrawColor(173, 166, 156);
      doc.setLineWidth(0.22);
      drawVectorPolygon(doc, inner, 'S');
    }

    if (hex.showWedges) {
      doc.setDrawColor(207, 200, 184);
      doc.setLineWidth(0.14);
      doc.setLineDashPattern([0.5, 0.5], 0);
      for (const v of outer) {
        doc.line(cxMm, cyMm, cxMm + (v.x - cxMm) * 0.88, cyMm + (v.y - cyMm) * 0.88);
      }
      doc.setLineDashPattern([], 0);
      const hub = getFlatTopHexVertices(rMm * 0.16, cxMm, cyMm);
      doc.setFillColor(fr, fg, fb);
      doc.setDrawColor(207, 200, 184);
      doc.setLineWidth(0.16);
      drawVectorPolygon(doc, hub, 'FD');
    }

    const [tr, tg, tb] = hexToRgb(st.textColor);
    doc.setTextColor(tr, tg, tb);
    if (hex.label) {
      const labelUnits = Math.min(7.8, Math.max(5.2, hex.r * 0.44));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(labelUnits * scale * ptPerMm);
      const yOff = hex.sublabel ? -rMm * 0.12 : 0.1;
      doc.text(hex.label, cxMm, cyMm + yOff, { align: 'center', baseline: 'middle' });
    }
    if (hex.sublabel) {
      const subUnits = Math.min(4.8, Math.max(3.6, hex.r * 0.25));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(subUnits * scale * ptPerMm);
      doc.text(hex.sublabel, cxMm, cyMm + rMm * 0.32, { align: 'center', baseline: 'middle' });
    }
  }

  // Highlighted matching seams
  for (const s of spec.seams) {
    const isPrimary = s.emphasis === 'primary';
    const isDashed = s.emphasis === 'dashed';
    const [cr, cg, cb] = hexToRgb(isPrimary ? '#173B2B' : isDashed ? '#2B4C7E' : '#5F826E');
    doc.setDrawColor(cr, cg, cb);
    doc.setLineWidth(isPrimary ? 0.85 : 0.45);
    if (isDashed) doc.setLineDashPattern([0.75, 0.6], 0);
    doc.line(sx(s.x1), sy(s.y1), sx(s.x2), sy(s.y2));
    if (isDashed) doc.setLineDashPattern([], 0);

    if (s.showMatchDots) {
      doc.setFillColor(196, 132, 29);
      doc.setDrawColor(250, 248, 244);
      doc.setLineWidth(0.16);
      const dotR = 1.65 * scale;
      doc.circle(sx(s.mx - s.nx * 3.1), sy(s.my - s.ny * 3.1), dotR, 'FD');
      doc.circle(sx(s.mx + s.nx * 3.1), sy(s.my + s.ny * 3.1), dotR, 'FD');
    }
  }

  // Tabletop tokens & markers
  for (const t of spec.tokens) {
    const rMm = t.r * scale;
    const cxMm = sx(t.cx);
    const cyMm = sy(t.cy);
    const outer = getFlatTopHexVertices(rMm, cxMm, cyMm);
    const inner = getFlatTopHexVertices(rMm * 0.78, cxMm, cyMm);

    const [fr, fg, fb] = hexToRgb(t.fill);
    doc.setFillColor(fr, fg, fb);
    doc.setDrawColor(41, 37, 36);
    doc.setLineWidth(0.22);
    drawVectorPolygon(doc, outer, 'FD');

    const [sr, sg, sb] = hexToRgb(t.stroke);
    doc.setDrawColor(sr, sg, sb);
    doc.setLineWidth(0.2);
    drawVectorPolygon(doc, inner, 'S');

    if (t.label) {
      const [tr, tg, tb] = hexToRgb(t.textColor);
      doc.setTextColor(tr, tg, tb);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(Math.max(4.6, t.r * 0.6) * scale * ptPerMm);
      doc.text(t.label, cxMm, cyMm + 0.1, { align: 'center', baseline: 'middle' });
    }
  }

  // Directional arrows
  for (const a of spec.arrows) {
    const [cr, cg, cb] = hexToRgb(a.color);
    doc.setDrawColor(cr, cg, cb);
    doc.setFillColor(cr, cg, cb);
    doc.setLineWidth(0.38);
    if (a.dashed) doc.setLineDashPattern([0.8, 0.65], 0);

    if (a.qx !== undefined && a.qy !== undefined) {
      const steps = 10;
      let prevX = a.x1;
      let prevY = a.y1;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const omt = 1 - t;
        const nx = omt * omt * a.x1 + 2 * omt * t * a.qx + t * t * a.x2;
        const ny = omt * omt * a.y1 + 2 * omt * t * a.qy + t * t * a.y2;
        doc.line(sx(prevX), sy(prevY), sx(nx), sy(ny));
        prevX = nx;
        prevY = ny;
      }
    } else {
      doc.line(sx(a.x1), sy(a.y1), sx(a.x2), sy(a.y2));
    }
    if (a.dashed) doc.setLineDashPattern([], 0);

    const refX = a.qx ?? a.x1;
    const refY = a.qy ?? a.y1;
    const angle = Math.atan2(a.y2 - refY, a.x2 - refX);
    const headLen = 4.2 * scale;
    const spread = 0.45;
    const tipX = sx(a.x2);
    const tipY = sy(a.y2);
    drawVectorPolygon(
      doc,
      [
        { x: tipX, y: tipY },
        { x: tipX - headLen * Math.cos(angle - spread), y: tipY - headLen * Math.sin(angle - spread) },
        { x: tipX - headLen * Math.cos(angle + spread), y: tipY - headLen * Math.sin(angle + spread) },
      ],
      'F',
    );
  }

  // Annotations
  for (const txt of spec.texts) {
    const [cr, cg, cb] = hexToRgb(txt.color);
    doc.setTextColor(cr, cg, cb);
    doc.setFont('helvetica', txt.bold ? 'bold' : 'normal');
    doc.setFontSize(txt.size * scale * ptPerMm);
    const align = txt.align === 'middle' ? 'center' : txt.align === 'end' ? 'right' : 'left';
    doc.text(sanitizePdfText(txt.text), sx(txt.x), sy(txt.y), { align });
  }

  return boxY + boxH + 3.5;
}

function appendRulebookPages(
  doc: jsPDF,
  deckCount: number,
  paperW: number,
  paperH: number,
  addFirstPage: boolean,
) {
  const margin = 14;
  const colGap = 9;
  const colW = (paperW - margin * 2 - colGap) / 2;
  const rightX = margin + colW + colGap;

  const drawRuleMetaRow = (
    x: number,
    y: number,
    meta: { prefix?: string; players: string; estimatedTime: string; pacing: string },
    compact: boolean,
  ) => {
    const iconSize = compact ? 2.15 : 2.35;
    const fontSize = compact ? 6.4 : 6.8;
    let cx = x;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    doc.setTextColor(23, 59, 43);

    if (meta.prefix) {
      doc.text(meta.prefix, cx, y);
      cx += doc.getTextWidth(meta.prefix) + 2.4;
    }

    drawPdfPlayersIcon(doc, cx, y - iconSize * 0.82, iconSize);
    cx += iconSize + 0.9;
    doc.text(meta.players, cx, y);
    cx += doc.getTextWidth(meta.players) + 2.6;

    drawPdfClockIcon(doc, cx, y - iconSize * 0.82, iconSize);
    cx += iconSize + 0.9;
    doc.text(meta.estimatedTime, cx, y);
    cx += doc.getTextWidth(meta.estimatedTime) + 1.8;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 113, 108);
    const remainingW = x + colW - cx;
    const pacingLabel = `· ${meta.pacing}`;
    if (remainingW > 12) {
      const clipped = doc.splitTextToSize(pacingLabel, remainingW)[0] ?? '';
      doc.text(clipped, cx, y);
    }
  };

  const writeNumberedSteps = (
    x: number,
    startY: number,
    heading: string,
    meta: { prefix?: string; players: string; estimatedTime: string; pacing: string },
    steps: Array<{ lead: string; body: string }>,
    compact = false,
  ): number => {
    let y = startY;
    drawRuleMetaRow(x, y, meta, compact);
    y += compact ? 4.4 : 4.8;

    doc.setFont('times', 'bold');
    doc.setFontSize(compact ? 11.8 : 12.5);
    doc.setTextColor(28, 25, 23);
    doc.text(heading, x, y);
    y += compact ? 4.8 : 5.2;

    const fontSize = compact ? 7.4 : 7.8;
    const lineH = compact ? 3.2 : 3.45;
    const stepGap = compact ? 1.25 : 1.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(45, 42, 38);
    steps.forEach((step, idx) => {
      const fullText = sanitizePdfText(`${idx + 1}. ${step.lead} ${step.body}`);
      const lines = doc.splitTextToSize(fullText, colW);
      doc.text(lines, x, y);
      y += lines.length * lineH + stepGap;
    });
    return y + 1.5;
  };

  const writeCalloutBox = (
    x: number,
    startY: number,
    title: string,
    notes: Array<{ lead: string; body: string }>,
    compact = false,
  ): number => {
    const pad = compact ? 2.8 : 3.2;
    const innerW = colW - pad * 2;
    const fontSize = compact ? 7.0 : 7.4;
    const lineH = compact ? 3.05 : 3.3;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    const prepared = notes.map((n) =>
      doc.splitTextToSize(sanitizePdfText(`${n.lead} ${n.body}`), innerW),
    );
    const textHeight = prepared.reduce((acc, lines) => acc + lines.length * lineH + 1.4, 0);
    const boxH = 7.5 + textHeight + pad;

    doc.setFillColor(247, 245, 240);
    doc.setDrawColor(214, 209, 196);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, startY, colW, boxH, 1.5, 1.5, 'FD');

    let y = startY + 4.8;
    doc.setFont('times', 'bold');
    doc.setFontSize(compact ? 8.6 : 9.2);
    doc.setTextColor(23, 59, 43);
    doc.text(title, x + pad, y);
    y += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(58, 54, 50);
    for (const lines of prepared) {
      doc.text(lines, x + pad, y);
      y += lines.length * lineH + 1.4;
    }
    return startY + boxH + 3.5;
  };

  const renderModeWithDiagramAndNotes = (
    x: number,
    startY: number,
    mode: (typeof ADDITIONAL_GAME_MODES)[number],
    compact = false,
  ): number => {
    let y = writeNumberedSteps(
      x,
      startY,
      `Game ${mode.number}: ${mode.title}`,
      {
        prefix: `GAME ${mode.number}`,
        players: mode.players,
        estimatedTime: mode.estimatedTime,
        pacing: mode.pacing,
      },
      mode.steps,
      compact,
    );
    y = drawVectorGameDiagram(doc, mode.number as GameDiagramId, x, y, colW);
    y = writeCalloutBox(x, y, `Game ${Number(mode.number)} Rule Notes`, mode.notes, compact);
    return y;
  };

  // --- RULEBOOK PAGE 1: Game 01 & Game 02 (with Geometry Diagrams, Deal Table & Scoring) ---
  if (addFirstPage) doc.addPage();
  drawRulebookHeader(
    doc,
    'Hexarium',
    'Real-Time Hex Race · Tactical Multi-Link',
    `Rulebook · Page 1 of ${RULEBOOK_PAGE_COUNT}`,
    paperW,
    margin,
  );

  // Left Column: Game 01 + Diagram 01 + Rule Notes + Deal Table
  let leftY = 35;
  leftY = writeNumberedSteps(
    margin,
    leftY,
    `Game 01: ${GAME_1_META.title}`,
    {
      players: GAME_1_META.players,
      estimatedTime: GAME_1_META.estimatedTime,
      pacing: GAME_1_META.pacing,
    },
    GAME_1_STEPS,
    true,
  );
  leftY = drawVectorGameDiagram(doc, '01', margin, leftY, colW);
  leftY = writeCalloutBox(margin, leftY, 'Game 1 Rule Notes & Edge Cases', GAME_1_VERIFICATION, true);

  // Deal Reference Table
  doc.setFont('times', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(28, 25, 23);
  doc.text(`Deal Table (${deckCount}-Card Deck)`, margin, leftY + 1.5);
  leftY += 4.5;

  const dealCols = [margin, margin + 20, margin + 39, margin + 60];
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  doc.setTextColor(100, 96, 90);
  doc.text('Players', dealCols[0], leftY);
  doc.text('Center', dealCols[1], leftY);
  doc.text('Per Player', dealCols[2], leftY);
  doc.text('Set Aside', dealCols[3], leftY);
  leftY += 1.8;
  doc.setDrawColor(214, 209, 196);
  doc.line(margin, leftY, margin + colW, leftY);
  leftY += 3.3;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(45, 42, 38);
  for (const p of [2, 3, 4, 5, 6]) {
    const d = computeDealBreakdown(deckCount, p);
    doc.text(`${p} Players`, dealCols[0], leftY);
    doc.text(`${d.centerCards}`, dealCols[1], leftY);
    doc.text(`${d.cardsPerPlayer} cards`, dealCols[2], leftY);
    doc.text(d.setAsideCards === 0 ? 'None (Exact)' : `${d.setAsideCards} cards`, dealCols[3], leftY);
    leftY += 3.6;
  }

  // Right Column: Game 02 + Quadratic Scoring Strip + Diagram 02 + Verification
  let rightY = 35;
  rightY = writeNumberedSteps(
    rightX,
    rightY,
    `Game 02: ${GAME_2_META.title}`,
    {
      players: GAME_2_META.players,
      estimatedTime: GAME_2_META.estimatedTime,
      pacing: GAME_2_META.pacing,
    },
    [...GAME_2_INTRO_STEPS, ...GAME_2_CLOSING_STEPS],
    true,
  );

  // Quadratic Scoring Bar
  const scoreBoxH = 12.5;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(23, 59, 43);
  doc.setLineWidth(0.3);
  doc.roundedRect(rightX, rightY, colW, scoreBoxH, 1.5, 1.5, 'FD');

  const tiers = [
    { label: 'Deadlock', pts: '0 pts' },
    { label: '1 Edge', pts: '1 pt' },
    { label: '2 Edges', pts: '4 pts' },
    { label: '3 Edges', pts: '9 pts' },
  ];
  const tierW = colW / 4;
  tiers.forEach((t, idx) => {
    const tx = rightX + idx * tierW + tierW / 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(120, 113, 108);
    doc.text(t.label, tx, rightY + 4.3, { align: 'center' });
    doc.setFont('times', 'bold');
    doc.setFontSize(9.8);
    doc.setTextColor(23, 59, 43);
    doc.text(t.pts, tx, rightY + 9.5, { align: 'center' });
  });
  rightY += scoreBoxH + 3.5;

  rightY = drawVectorGameDiagram(doc, '02', rightX, rightY, colW);
  writeCalloutBox(rightX, rightY, 'Game 2 Rule Notes & Variants', GAME_2_VERIFICATION, true);
  drawRulebookFooter(doc, paperW, paperH, margin);

  // --- RULEBOOK PAGE 2: Games 03–04 (Honeycomb Territory & Twin Blossom Chain) ---
  doc.addPage();
  drawRulebookHeader(
    doc,
    'Hexarium',
    'Honeycomb Territory · Twin Blossom Chain',
    `Rulebook · Page 2 of ${RULEBOOK_PAGE_COUNT}`,
    paperW,
    margin,
  );
  renderModeWithDiagramAndNotes(margin, 36, ADDITIONAL_GAME_MODES[0], false);
  renderModeWithDiagramAndNotes(rightX, 36, ADDITIONAL_GAME_MODES[1], false);
  drawRulebookFooter(doc, paperW, paperH, margin);

  // --- RULEBOOK PAGE 3: Games 05–06 (Garden Architect & Hive Sabotage) ---
  doc.addPage();
  drawRulebookHeader(
    doc,
    'Hexarium',
    'Garden Architect · Hive Sabotage',
    `Rulebook · Page 3 of ${RULEBOOK_PAGE_COUNT}`,
    paperW,
    margin,
  );
  renderModeWithDiagramAndNotes(margin, 36, ADDITIONAL_GAME_MODES[2], false);
  renderModeWithDiagramAndNotes(rightX, 36, ADDITIONAL_GAME_MODES[3], false);
  drawRulebookFooter(doc, paperW, paperH, margin);

  // --- RULEBOOK PAGE 4: Games 07–08 (Autumn Containment & Silent Pollination) ---
  doc.addPage();
  drawRulebookHeader(
    doc,
    'Hexarium',
    'Autumn Containment · Silent Pollination',
    `Rulebook · Page 4 of ${RULEBOOK_PAGE_COUNT}`,
    paperW,
    margin,
  );
  renderModeWithDiagramAndNotes(margin, 36, ADDITIONAL_GAME_MODES[4], false);
  renderModeWithDiagramAndNotes(rightX, 36, ADDITIONAL_GAME_MODES[5], false);
  drawRulebookFooter(doc, paperW, paperH, margin);

  // --- RULEBOOK PAGE 5: Games 09–10 (Botanical Foliage Modes: Herbarium Match & Canopy & Understory) ---
  doc.addPage();
  drawRulebookHeader(
    doc,
    'Hexarium',
    'Herbarium Match · Canopy & Understory',
    `Rulebook · Page 5 of ${RULEBOOK_PAGE_COUNT}`,
    paperW,
    margin,
  );
  renderModeWithDiagramAndNotes(margin, 36, ADDITIONAL_GAME_MODES[6], false);
  renderModeWithDiagramAndNotes(rightX, 36, ADDITIONAL_GAME_MODES[7], false);
  drawRulebookFooter(doc, paperW, paperH, margin);

  // --- RULEBOOK PAGE 6: Games 11–12 (Botanical Foliage Modes: Field Botanist’s Sprint & Seasonal Harvest) ---
  doc.addPage();
  drawRulebookHeader(
    doc,
    'Hexarium',
    'Field Botanist’s Sprint · Seasonal Harvest',
    `Rulebook · Page 6 of ${RULEBOOK_PAGE_COUNT}`,
    paperW,
    margin,
  );
  renderModeWithDiagramAndNotes(margin, 36, ADDITIONAL_GAME_MODES[8], false);
  renderModeWithDiagramAndNotes(rightX, 36, ADDITIONAL_GAME_MODES[9], false);
  drawRulebookFooter(doc, paperW, paperH, margin);
}

/**
 * Generates and downloads a standalone printable 6-page PDF rulebook (A4 or US Letter).
 */
export function exportRulesToPdf(
  deckCount: number,
  _themeName: string,
  paperSize: PaperSizeId = 'a4',
): string {
  const paper = PAPER_SPECS[paperSize];
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [paper.widthMm, paper.heightMm],
    compress: true,
  });

  appendRulebookPages(doc, deckCount, paper.widthMm, paper.heightMm, false);

  const filename = `hexarium-rules-${deckCount}cards-${paperSize}.pdf`;
  doc.save(filename);
  return filename;
}

export async function exportDeckToPdf(
  deck: HexCard[],
  theme: CardTheme,
  config: PrintConfig,
  onProgress?: (percent: number, status: string) => void,
): Promise<string> {
  onProgress?.(4, 'Loading bloom & foliage botanical illustrations…');

  const flowerImageMap = new Map<number, HTMLImageElement>();
  const leafImageMap = new Map<number, HTMLImageElement>();

  const [coverImage] = await Promise.all([
    config.includeCoverPage
      ? loadImage(hexariumCoverArtUrl).catch(() => null)
      : Promise.resolve(null),
    ...theme.symbols.map(async (sym) => {
      const flowerImg = await loadImage(sym.imageUrl);
      flowerImageMap.set(sym.id, flowerImg);
      if (config.includeCardBacks) {
        const leafImg = await loadImage(sym.leafImageUrl);
        leafImageMap.set(sym.id, leafImg);
      }
    }),
  ]);

  const plan = buildSheetPlan(deck.length, config);
  const { paper, slotsPerPage, cardPages } = plan;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [paper.widthMm, paper.heightMm],
    compress: true,
  });

  const hexW = config.cardDiameterMm;
  const hexH = (Math.sqrt(3) * config.cardDiameterMm) / 2;

  let isFirstPdfPage = true;
  const totalCardFaces = deck.length * (config.includeCardBacks ? 2 : 1);
  let renderedFaces = 0;

  for (const pageDesc of plan.pages) {
    if (pageDesc.kind === 'rules') {
      // appendRulebookPages outputs all 6 rulebook pages at once when rulePage === 1
      if (pageDesc.rulePage === 1) {
        onProgress?.(96, `Adding ${RULEBOOK_PAGE_COUNT}-page printable rulebook…`);
        appendRulebookPages(
          doc,
          deck.length,
          paper.widthMm,
          paper.heightMm,
          !isFirstPdfPage,
        );
        isFirstPdfPage = false;
      }
      continue;
    }

    if (!isFirstPdfPage) {
      doc.addPage();
    }
    isFirstPdfPage = false;

    if (pageDesc.kind === 'print-guide') {
      onProgress?.(7, 'Rendering printing & assembly guide…');
      drawPrintGuidePage(doc, paper, plan, config, deck.length);
      continue;
    }

    if (pageDesc.kind === 'cover') {
      onProgress?.(9, 'Rendering floral cover page & 12-game directory…');
      drawCoverPage(doc, paper, config, deck.length, coverImage);
      continue;
    }

    if (pageDesc.kind === 'duplex-blank') {
      drawDuplexBlankPage(doc, paper, pageDesc.variant);
      continue;
    }

    if (pageDesc.kind === 'card-front') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(120, 113, 108);
      doc.text(
        `Hexarium · Card Sheet ${pageDesc.sheetIndex + 1} of ${cardPages} · ${config.cardDiameterMm} mm`,
        plan.marginMm,
        7.2,
      );

      const activeFrontSlots: HexPlacementMm[] = [];
      for (let slotIdx = 0; slotIdx < pageDesc.cardCount; slotIdx++) {
        const slot = slotsPerPage[slotIdx];
        if (slot) activeFrontSlots.push(slot);
      }

      for (let slotIdx = 0; slotIdx < pageDesc.cardCount; slotIdx++) {
        const card = deck[pageDesc.cardStartIndex + slotIdx];
        const slot = slotsPerPage[slotIdx];
        if (!card || !slot) continue;

        const dataUrl = renderCardToDataUrl(card, theme, flowerImageMap, config, 'front');
        doc.addImage(
          dataUrl,
          'PNG',
          slot.cx - hexW / 2,
          slot.cy - hexH / 2,
          hexW,
          hexH,
          undefined,
          'FAST',
        );
        drawVectorHexOutline(
          doc,
          slot.cx,
          slot.cy,
          slot.radius,
          theme.cardBorderColor,
          config.showCutMarks,
          activeFrontSlots,
          slotIdx,
        );

        renderedFaces += 1;
        const pct = Math.min(89, 10 + Math.round((renderedFaces / totalCardFaces) * 78));
        onProgress?.(pct, `Rendering bloom front ${card.cardNumber} of ${deck.length}…`);
      }
      drawSharedSeamCutGuides(doc, activeFrontSlots, false);
      continue;
    }

    if (pageDesc.kind === 'card-back') {
      const useBackBleed = config.forgivingBackBleed;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(120, 113, 108);
      doc.text(
        config.backFlipMode === 'short-edge'
          ? `Hexarium · Card Backs Sheet ${pageDesc.sheetIndex + 1} of ${cardPages} (180° Flipped) · ${config.cardDiameterMm} mm`
          : `Hexarium · Card Backs Sheet ${pageDesc.sheetIndex + 1} of ${cardPages} · ${config.cardDiameterMm} mm`,
        plan.marginMm,
        7.2,
      );

      const activeBackSlots: HexPlacementMm[] = [];
      for (let slotIdx = 0; slotIdx < pageDesc.cardCount; slotIdx++) {
        const slot = slotsPerPage[slotIdx];
        if (!slot) continue;
        const mapped = mapFrontPointToBack(slot.cx, slot.cy, paper, config.backFlipMode);
        activeBackSlots.push({ cx: mapped.cx, cy: mapped.cy, radius: slot.radius });
      }

      // First pass: continuous +4 mm antique parchment bleed behind all back cards when Forgiving Back Bleed is enabled
      if (useBackBleed) {
        const [br, bg, bb] = hexToRgb(theme.cardBackBackground);
        doc.setFillColor(br, bg, bb);
        for (const bSlot of activeBackSlots) {
          const bleedR = computeHexBleedRadius(bSlot.radius, CARD_BACK_BLEED_MM);
          drawVectorPolygon(doc, getFlatTopHexVertices(bleedR, bSlot.cx, bSlot.cy), 'F');
        }
      }

      for (let slotIdx = 0; slotIdx < pageDesc.cardCount; slotIdx++) {
        const card = deck[pageDesc.cardStartIndex + slotIdx];
        const slot = slotsPerPage[slotIdx];
        if (!card || !slot) continue;

        const mapped = mapFrontPointToBack(slot.cx, slot.cy, paper, config.backFlipMode);
        const dataUrl = renderCardToDataUrl(
          card,
          theme,
          leafImageMap,
          config,
          'back',
          mapped.rotate180,
        );
        doc.addImage(
          dataUrl,
          'PNG',
          mapped.cx - hexW / 2,
          mapped.cy - hexH / 2,
          hexW,
          hexH,
          undefined,
          'FAST',
        );
        if (!useBackBleed) {
          drawVectorHexOutline(
            doc,
            mapped.cx,
            mapped.cy,
            slot.radius,
            theme.cardBackBorderColor,
            config.showCutMarks,
            activeBackSlots,
            slotIdx,
          );
        }

        renderedFaces += 1;
        const pct = Math.min(89, 10 + Math.round((renderedFaces / totalCardFaces) * 78));
        onProgress?.(pct, `Rendering foliage back ${card.cardNumber} of ${deck.length}…`);
      }
      if (!useBackBleed) {
        drawSharedSeamCutGuides(doc, activeBackSlots, true);
      }
      continue;
    }

    if (pageDesc.kind === 'tokens-front') {
      onProgress?.(92, 'Adding 88-token hexagonal game sheet (front)…');
      appendTokensSheetPage(doc, paper, plan.marginMm, config.showCutMarks, false, false);
      continue;
    }

    if (pageDesc.kind === 'tokens-back') {
      onProgress?.(94, 'Adding aligned 88-token game sheet (back)…');
      appendTokensSheetPage(
        doc,
        paper,
        plan.marginMm,
        config.showCutMarks,
        false,
        true,
        config.backFlipMode,
        config.forgivingBackBleed,
      );
    }
  }

  const langSuffix = config.plantLanguage === 'ro' ? '-ro' : '';
  const modeSuffix = config.interleaveBacksForDuplex
    ? '-duplex'
    : config.backFlipMode === 'short-edge'
      ? '-same-pos-flip'
      : '';
  const filename = `hexarium-${theme.id}-${deck.length}cards-${config.paperSize}${langSuffix}${modeSuffix}.pdf`;
  onProgress?.(100, `Saving ${filename}…`);
  doc.save(filename);
  return filename;
}
