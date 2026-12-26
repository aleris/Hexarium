import type { DeckVariantId } from './deckMath';
import type { PlantNameLanguage } from '../themes/types';
import { RULEBOOK_PAGE_COUNT } from './rulesData';

export type PaperSizeId = 'a4' | 'letter';
export type PrintLayoutMode = 'spaced' | 'honeycomb';
export const CARD_SIZE_OPTIONS_MM = [60, 70, 85] as const;
/** Extra perpendicular bleed (in mm) added around every flat edge on forgiving card backs. */
export const CARD_BACK_BLEED_MM = 4.0;
/** Extra perpendicular bleed (in mm) added around every flat edge on forgiving token backs (keeps gap between different token colors). */
export const TOKEN_BACK_BLEED_MM = 1.1;
/**
 * How back sheets register to printed front sheets:
 * - 'short-edge': Non-duplex printers where reloading a printed sheet in the exact same position
 *   prints upside-down on the lower/back side (x preserved, y = paperH - y, artwork rotated 180°).
 * - 'long-edge': Standard left-to-right flip (x = paperW - x, y preserved, upright artwork).
 */
export type BackFlipMode = 'short-edge' | 'long-edge';

export interface PaperSpec {
  id: PaperSizeId;
  label: string;
  widthMm: number;
  heightMm: number;
}

export const PAPER_SPECS: Record<PaperSizeId, PaperSpec> = {
  a4: { id: 'a4', label: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
  letter: { id: 'letter', label: 'US Letter (215.9 × 279.4 mm)', widthMm: 215.9, heightMm: 279.4 },
};

export interface PrintConfig {
  paperSize: PaperSizeId;
  /** Circumdiameter (corner-to-corner width of flat-top hexagon) in millimeters. */
  cardDiameterMm: number;
  layoutMode: PrintLayoutMode;
  deckVariant: DeckVariantId;
  /** Language used for the common plant names on cards, previews, and PDFs. */
  plantLanguage: PlantNameLanguage;
  showWedgeDividers: boolean;
  showCutMarks: boolean;
  /** Separate Page 1 with printing, cutting & token assembly instructions (throwaway reference page). */
  includePrintGuide: boolean;
  /** Keepable illustrated collector title page with game list, players, times, and creator credit. */
  includeCoverPage: boolean;
  includeCardBacks: boolean;
  /** When true, inserts mirrored back pages directly after each front card/token sheet for auto-duplex printers. */
  interleaveBacksForDuplex: boolean;
  /** Controls whether back sheets are pre-flipped 180° along the short edge (same-position reload) or mirrored left-to-right along the long edge. */
  backFlipMode: BackFlipMode;
  /** Extends back-side fills past the cut edge (+4 mm parchment on cards, +1.1 mm on tokens), gently insets borderless back artwork, and removes outer back borders/ticks so up to 4 mm printer shift or tray skew stays invisible when cutting from the front. */
  forgivingBackBleed: boolean;
  includeTokensSheet: boolean;
  includeTokenBacks: boolean;
  includeRulesPage: boolean;
}

export const DEFAULT_PRINT_CONFIG: PrintConfig = {
  paperSize: 'a4',
  cardDiameterMm: 70,
  layoutMode: 'honeycomb',
  deckVariant: 'extended-57',
  plantLanguage: 'en',
  showWedgeDividers: true,
  showCutMarks: true,
  includePrintGuide: true,
  includeCoverPage: true,
  includeCardBacks: true,
  interleaveBacksForDuplex: false,
  backFlipMode: 'short-edge',
  forgivingBackBleed: true,
  includeTokensSheet: true,
  includeTokenBacks: true,
  includeRulesPage: true,
};

export interface HexPlacementMm {
  /** Center X on the page in mm. */
  cx: number;
  /** Center Y on the page in mm. */
  cy: number;
  /** Circumradius R = diameter / 2 in mm. */
  radius: number;
}

export interface BackSlotTransform {
  cx: number;
  cy: number;
  rotate180: boolean;
}

/**
 * Maps a front-sheet center point (cx, cy) to its exact physical back-sheet coordinate and rotation.
 * - 'short-edge': top-to-bottom flip for non-duplex printers that print flipped on the underside
 *   when sheets are reloaded in the exact same position -> (cx, paper.heightMm - cy), rotated 180°.
 * - 'long-edge': standard left-to-right flip -> (paper.widthMm - cx, cy), upright (0°).
 */
export function mapFrontPointToBack(
  cx: number,
  cy: number,
  paper: PaperSpec,
  backFlipMode: BackFlipMode,
): BackSlotTransform {
  if (backFlipMode === 'short-edge') {
    return {
      cx,
      cy: paper.heightMm - cy,
      rotate180: true,
    };
  }
  return {
    cx: paper.widthMm - cx,
    cy,
    rotate180: false,
  };
}

/**
 * Computes the circumradius of a flat-top hexagon whose 6 flat edges are expanded outward
 * perpendicularly by `bleedMm` (apothem increases from (sqrt(3)/2)*R to (sqrt(3)/2)*R + bleedMm).
 */
export function computeHexBleedRadius(radiusMm: number, bleedMm: number): number {
  return radiusMm + (2 * bleedMm) / Math.sqrt(3);
}

export type TokenEmblem = 'clover' | 'sun' | 'diamond' | 'acorn' | 'none';

export interface TokenPlacementMm {
  id: string;
  cx: number;
  cy: number;
  radius: number;
  category: 'player' | 'score' | 'special';
  group: string;
  fillColor: string;
  innerBorderColor: string;
  textColor: string;
  label: string;
  sublabel?: string;
  emblem: TokenEmblem;
}

export interface TokenSectionHeaderMm {
  x: number;
  y: number;
  title: string;
  subtitle?: string;
}

export interface TokenSheetLayout {
  paper: PaperSpec;
  marginMm: number;
  headers: TokenSectionHeaderMm[];
  tokens: TokenPlacementMm[];
}

export type DuplexBlankVariant = 'plain' | 'cover-back';

export type PdfPageDescriptor =
  | { kind: 'print-guide'; pageNumber: number }
  | { kind: 'cover'; pageNumber: number }
  | { kind: 'duplex-blank'; pageNumber: number; variant: DuplexBlankVariant }
  | {
      kind: 'card-front';
      pageNumber: number;
      sheetIndex: number;
      cardStartIndex: number;
      cardCount: number;
    }
  | {
      kind: 'card-back';
      pageNumber: number;
      /** 0-based front sheet index matched 1-to-1 with its corresponding card-front sheet. */
      sheetIndex: number;
      cardStartIndex: number;
      cardCount: number;
    }
  | { kind: 'tokens-front'; pageNumber: number }
  | { kind: 'tokens-back'; pageNumber: number }
  | { kind: 'rules'; pageNumber: number; rulePage: 1 | 2 | 3 | 4 | 5 | 6 };

export interface PrintingInstructionStep {
  lead: string;
  body: string;
}

export interface PrintingInstructionsGuide {
  heading: string;
  modeBadge: string;
  quickSettings: string;
  steps: PrintingInstructionStep[];
  cuttingAndTokensNotes: PrintingInstructionStep[];
  sheetSummary: string;
}

export interface SheetPlan {
  paper: PaperSpec;
  marginMm: number;
  slotsPerPage: HexPlacementMm[];
  cardsPerPage: number;
  guidePages: number;
  coverPages: number;
  cardPages: number;
  backPages: number;
  tokenPages: number;
  rulesPages: number;
  totalPages: number;
  pages: PdfPageDescriptor[];
}

/**
 * Computes exact flat-top hexagonal card positions on a single print sheet in millimeters.
 *
 * - 'spaced': Clean rectangular grid with safe 3mm scissor gutters around every hexagon.
 * - 'honeycomb': Tight offset tessellation where adjacent columns interlock by 1.5*R horizontally
 *   and sqrt(3)*R vertically, sharing clean straight-line cut seams.
 */
export function computeSheetSlotPositions(
  paper: PaperSpec,
  cardDiameterMm: number,
  layoutMode: PrintLayoutMode,
  marginMm = 11,
): HexPlacementMm[] {
  const r = cardDiameterMm / 2;
  const hexWidth = 2 * r;
  const hexHeight = Math.sqrt(3) * r;
  const usableW = paper.widthMm - 2 * marginMm;
  const usableH = paper.heightMm - 2 * marginMm;

  if (layoutMode === 'spaced') {
    const gapMm = 3;
    const stepX = hexWidth + gapMm;
    const stepY = hexHeight + gapMm;
    const cols = Math.max(1, Math.floor((usableW + gapMm) / stepX));
    const rows = Math.max(1, Math.floor((usableH + gapMm) / stepY));

    const gridW = cols * hexWidth + (cols - 1) * gapMm;
    const gridH = rows * hexHeight + (rows - 1) * gapMm;
    const startX = (paper.widthMm - gridW) / 2 + r;
    const startY = (paper.heightMm - gridH) / 2 + hexHeight / 2;

    const slots: HexPlacementMm[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        slots.push({
          cx: startX + col * stepX,
          cy: startY + row * stepY,
          radius: r,
        });
      }
    }
    return slots;
  }

  // Honeycomb tight tessellation (flat-top hex columns step by 1.5*R, odd columns shift down by hexHeight/2)
  const colStep = 1.5 * r;
  const rowStep = hexHeight;
  const cols = Math.max(1, Math.floor((usableW - hexWidth) / colStep) + 1);
  const rawSlots: Array<{ cx: number; cy: number }> = [];

  for (let col = 0; col < cols; col++) {
    const x = r + col * colStep;
    const yOffset = col % 2 === 1 ? hexHeight / 2 : 0;
    const maxRowsForCol = Math.floor((usableH - yOffset) / rowStep);
    for (let row = 0; row < maxRowsForCol; row++) {
      const y = yOffset + hexHeight / 2 + row * rowStep;
      if (y + hexHeight / 2 <= usableH + 0.01) {
        rawSlots.push({ cx: x, cy: y });
      }
    }
  }

  if (rawSlots.length === 0) {
    return [{ cx: paper.widthMm / 2, cy: paper.heightMm / 2, radius: r }];
  }

  // Center the honeycomb block cleanly on the sheet
  const minX = Math.min(...rawSlots.map((s) => s.cx - r));
  const maxX = Math.max(...rawSlots.map((s) => s.cx + r));
  const minY = Math.min(...rawSlots.map((s) => s.cy - hexHeight / 2));
  const maxY = Math.max(...rawSlots.map((s) => s.cy + hexHeight / 2));

  const offsetX = (paper.widthMm - (maxX - minX)) / 2 - minX;
  const offsetY = (paper.heightMm - (maxY - minY)) / 2 - minY;

  return rawSlots.map((s) => ({
    cx: s.cx + offsetX,
    cy: s.cy + offsetY,
    radius: r,
  }));
}

export interface SharedHexSeamMm {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Finds all unique shared seam segments where two flat-top hexagons touch edge-to-edge
 * (center-to-center distance ≈ sqrt(3) * R). Used to render subtle center cut guides down
 * the exact middle of doubled borders in Honeycomb Tight mode.
 */
export function computeSharedHexSeams(slots: readonly HexPlacementMm[]): SharedHexSeamMm[] {
  const seams: SharedHexSeamMm[] = [];
  const sqrt3 = Math.sqrt(3);

  for (let i = 0; i < slots.length; i++) {
    const a = slots[i];
    for (let j = i + 1; j < slots.length; j++) {
      const b = slots[j];
      const dx = b.cx - a.cx;
      const dy = b.cy - a.cy;
      const dist = Math.hypot(dx, dy);
      const expectedDist = sqrt3 * a.radius;
      if (Math.abs(dist - expectedDist) <= 0.35 && dist > 0.01) {
        const mx = (a.cx + b.cx) / 2;
        const my = (a.cy + b.cy) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        const halfEdge = a.radius / 2;
        seams.push({
          x1: mx - ny * halfEdge,
          y1: my + nx * halfEdge,
          x2: mx + ny * halfEdge,
          y2: my - nx * halfEdge,
        });
      }
    }
  }
  return seams;
}

/**
 * Returns true if an outward cut-tick ray starting at vertex `v` along unit vector `(ux, uy)`
 * extends cleanly into empty paper rather than into or along an adjacent card's interior/seam.
 */
export function isOuterVertexRayClear(
  v: { x: number; y: number },
  ux: number,
  uy: number,
  slots: readonly HexPlacementMm[],
  ownIndex: number,
): boolean {
  const px = v.x + ux * 1.4;
  const py = v.y + uy * 1.4;
  const sqrt3 = Math.sqrt(3);

  for (let j = 0; j < slots.length; j++) {
    if (j === ownIndex) continue;
    const s = slots[j];
    const rPad = s.radius + 0.4;
    const dx = Math.abs(px - s.cx);
    const dy = Math.abs(py - s.cy);
    if (dy <= (sqrt3 / 2) * rPad && sqrt3 * dx + dy <= sqrt3 * rPad) {
      return false;
    }
  }
  return true;
}

/**
 * Builds the exact millimeter layout for the 88-token Hexarium printable sheet:
 * - 48 Player Territory / Marker Tokens (4 botanical colors × 12 tokens in 2×2 easy-cut quadrants)
 * - 36 Scoring Chits (18 × +1, 9 × +4, 5 × +9, 4 × +10 Ring Bonus)
 * - 4 Special Mode Markers (1ST PLAYER, CHAIN HEAD, GOLDEN CENTER, FIRST BLOOM +8)
 * Fits cleanly within margins on both A4 (210×297 mm) and US Letter (215.9×279.4 mm).
 */
export function buildTokenSheetLayout(paper: PaperSpec, marginMm = 11): TokenSheetLayout {
  const tokens: TokenPlacementMm[] = [];
  const headers: TokenSectionHeaderMm[] = [];

  // --- SECTION 1: 48 Player Territory Tokens (4 colors × 12 tokens, 4×3 quadrants, 19 mm hex) ---
  const pDiam = 19;
  const pR = pDiam / 2;
  const pHexH = Math.sqrt(3) * pR; // 16.45 mm
  const pGap = 2.4;
  const quadW = 4 * pDiam + 3 * pGap; // 83.2 mm
  const quadGapX = 10;
  const totalPlayerW = quadW * 2 + quadGapX; // 176.4 mm
  const playerStartX = (paper.widthMm - totalPlayerW) / 2;

  const playerFactions: Array<{
    name: string;
    fillColor: string;
    innerBorderColor: string;
    textColor: string;
    emblem: TokenEmblem;
  }> = [
    {
      name: 'Player 1 · Forest Pine (×12)',
      fillColor: '#1E4D38',
      innerBorderColor: '#A7C4B5',
      textColor: '#F5F1E7',
      emblem: 'clover',
    },
    {
      name: 'Player 2 · Terracotta (×12)',
      fillColor: '#B44B2F',
      innerBorderColor: '#F0BFA8',
      textColor: '#FDF8F2',
      emblem: 'sun',
    },
    {
      name: 'Player 3 · Cobalt Indigo (×12)',
      fillColor: '#2B4C7E',
      innerBorderColor: '#AEC5E3',
      textColor: '#F4F7FC',
      emblem: 'diamond',
    },
    {
      name: 'Player 4 · Harvest Ochre (×12)',
      fillColor: '#C4841D',
      innerBorderColor: '#F5DBA4',
      textColor: '#FFFDF7',
      emblem: 'acorn',
    },
  ];

  const section1TopY = 17;
  const quadRowHeight = 3 * pHexH + 2 * pGap; // 54.16 mm
  const quadLabelHeight = 5.2;
  const quadGapY = 6.5;

  playerFactions.forEach((faction, qIdx) => {
    const qCol = qIdx % 2;
    const qRow = Math.floor(qIdx / 2);
    const qOriginX = playerStartX + qCol * (quadW + quadGapX);
    const qOriginY = section1TopY + qRow * (quadLabelHeight + quadRowHeight + quadGapY);

    headers.push({
      x: qOriginX,
      y: qOriginY,
      title: faction.name,
    });

    const firstCenterY = qOriginY + quadLabelHeight + pHexH / 2 - 1.2;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        tokens.push({
          id: `player-${qIdx + 1}-${r * 4 + c + 1}`,
          cx: qOriginX + pR + c * (pDiam + pGap),
          cy: firstCenterY + r * (pHexH + pGap),
          radius: pR,
          category: 'player',
          group: faction.name,
          fillColor: faction.fillColor,
          innerBorderColor: faction.innerBorderColor,
          textColor: faction.textColor,
          label: '',
          emblem: faction.emblem,
        });
      }
    }
  });

  // --- SECTION 2: 36 Scoring Point Tokens (18 mm hex, 9 cols × 4 rows) ---
  const sDiam = 18;
  const sR = sDiam / 2;
  const sHexH = Math.sqrt(3) * sR; // 15.59 mm
  const sGap = 2.4;
  const scoreGridW = 9 * sDiam + 8 * sGap; // 181.2 mm
  const scoreStartX = (paper.widthMm - scoreGridW) / 2;
  const section2HeaderY = section1TopY + 2 * (quadLabelHeight + quadRowHeight) + quadGapY + 7.5;

  headers.push({
    x: scoreStartX,
    y: section2HeaderY,
    title: 'Scoring & Multi-Link Point Tokens (×36)',
    subtitle: '18 × +1 pt  ·  9 × +4 pts  ·  5 × +9 pts  ·  4 × +10 Ring Bonus',
  });

  const scoreDefs: Array<{
    fillColor: string;
    innerBorderColor: string;
    textColor: string;
    label: string;
    sublabel: string;
  }> = [
    ...Array.from({ length: 18 }, () => ({
      fillColor: '#F5F1E7',
      innerBorderColor: '#CCC5B6',
      textColor: '#173B2B',
      label: '+1',
      sublabel: 'PT',
    })),
    ...Array.from({ length: 9 }, () => ({
      fillColor: '#F6E7C8',
      innerBorderColor: '#C4841D',
      textColor: '#7C4B08',
      label: '+4',
      sublabel: '2-LINK',
    })),
    ...Array.from({ length: 5 }, () => ({
      fillColor: '#173B2B',
      innerBorderColor: '#8FB29F',
      textColor: '#F5F1E7',
      label: '+9',
      sublabel: '3-LINK',
    })),
    ...Array.from({ length: 4 }, () => ({
      fillColor: '#8B2E2B',
      innerBorderColor: '#E8B89A',
      textColor: '#FFF7F0',
      label: '+10',
      sublabel: 'RING',
    })),
  ];

  const scoreFirstCenterY = section2HeaderY + 4.4 + sHexH / 2;
  scoreDefs.forEach((def, idx) => {
    const col = idx % 9;
    const row = Math.floor(idx / 9);
    tokens.push({
      id: `score-${idx + 1}`,
      cx: scoreStartX + sR + col * (sDiam + sGap),
      cy: scoreFirstCenterY + row * (sHexH + sGap),
      radius: sR,
      category: 'score',
      group: def.label,
      fillColor: def.fillColor,
      innerBorderColor: def.innerBorderColor,
      textColor: def.textColor,
      label: def.label,
      sublabel: def.sublabel,
      emblem: 'none',
    });
  });

  // --- SECTION 3: 4 Special Tabletop Markers (32 mm hex) ---
  const mDiam = 32;
  const mR = mDiam / 2;
  const mHexH = Math.sqrt(3) * mR; // 27.71 mm
  const section3HeaderY = scoreFirstCenterY + 3 * (sHexH + sGap) + sHexH / 2 + 6.5;

  headers.push({
    x: scoreStartX,
    y: section3HeaderY,
    title: 'Special Mode Markers (×4)',
    subtitle: 'Turn Order · Twin Blossom Chain · Hive Sabotage',
  });

  const specialMarkers = [
    {
      id: 'special-first-player',
      label: '1ST',
      sublabel: 'PLAYER',
      fillColor: '#F5F1E7',
      innerBorderColor: '#173B2B',
      textColor: '#173B2B',
    },
    {
      id: 'special-chain-head',
      label: 'CHAIN',
      sublabel: 'HEAD',
      fillColor: '#2B4C7E',
      innerBorderColor: '#AEC5E3',
      textColor: '#F4F7FC',
    },
    {
      id: 'special-golden-center',
      label: 'GOLDEN',
      sublabel: 'CENTER',
      fillColor: '#C4841D',
      innerBorderColor: '#F8E3B4',
      textColor: '#FFFDF7',
    },
    {
      id: 'special-first-bloom',
      label: 'BLOOM',
      sublabel: '+8 PTS',
      fillColor: '#173B2B',
      innerBorderColor: '#D9A74A',
      textColor: '#F9E6B3',
    },
  ];

  const markerCenterY = section3HeaderY + 3.8 + mHexH / 2;
  const markerSpan = scoreGridW - mDiam;
  const markerStepX = markerSpan / 3;

  specialMarkers.forEach((m, idx) => {
    tokens.push({
      id: m.id,
      cx: scoreStartX + mR + idx * markerStepX,
      cy: markerCenterY,
      radius: mR,
      category: 'special',
      group: 'Special Markers',
      fillColor: m.fillColor,
      innerBorderColor: m.innerBorderColor,
      textColor: m.textColor,
      label: m.label,
      sublabel: m.sublabel,
      emblem: 'none',
    });
  });

  return {
    paper,
    marginMm,
    headers,
    tokens,
  };
}

/**
 * Plans the complete page count, slot positions, and exact ordered page list for a deck print job.
 * Supports both compact single-sided / manual-feed PDFs and automatic duplex-interleaved PDFs.
 */
export function buildSheetPlan(totalCards: number, config: PrintConfig): SheetPlan {
  const paper = PAPER_SPECS[config.paperSize];
  const marginMm = 11;
  const slotsPerPage = computeSheetSlotPositions(
    paper,
    config.cardDiameterMm,
    config.layoutMode,
    marginMm,
  );
  const cardsPerPage = slotsPerPage.length;
  const cardPages = Math.ceil(totalCards / cardsPerPage);
  const pages: PdfPageDescriptor[] = [];

  type PageDraft = PdfPageDescriptor extends infer U
    ? U extends PdfPageDescriptor
      ? Omit<U, 'pageNumber'>
      : never
    : never;

  const pushPage = (desc: PageDraft) => {
    pages.push({ ...desc, pageNumber: pages.length + 1 } as PdfPageDescriptor);
  };

  let guidePages = 0;
  let coverPages = 0;
  let backPages = 0;
  let tokenPages = 0;
  let rulesPages = 0;

  if (config.includePrintGuide) {
    pushPage({ kind: 'print-guide' });
    guidePages += 1;
    if (config.interleaveBacksForDuplex) {
      pushPage({ kind: 'duplex-blank', variant: 'plain' });
      guidePages += 1;
    }
  }

  if (config.includeCoverPage) {
    pushPage({ kind: 'cover' });
    coverPages += 1;
    if (config.interleaveBacksForDuplex) {
      pushPage({ kind: 'duplex-blank', variant: 'cover-back' });
      coverPages += 1;
    }
  }

  if (config.interleaveBacksForDuplex) {
    for (let sheetIdx = 0; sheetIdx < cardPages; sheetIdx++) {
      const cardStartIndex = sheetIdx * cardsPerPage;
      const cardCount = Math.min(cardsPerPage, totalCards - cardStartIndex);
      pushPage({ kind: 'card-front', sheetIndex: sheetIdx, cardStartIndex, cardCount });
      if (config.includeCardBacks) {
        pushPage({ kind: 'card-back', sheetIndex: sheetIdx, cardStartIndex, cardCount });
        backPages += 1;
      }
    }
  } else {
    for (let sheetIdx = 0; sheetIdx < cardPages; sheetIdx++) {
      const cardStartIndex = sheetIdx * cardsPerPage;
      const cardCount = Math.min(cardsPerPage, totalCards - cardStartIndex);
      pushPage({ kind: 'card-front', sheetIndex: sheetIdx, cardStartIndex, cardCount });
    }
    if (config.includeCardBacks) {
      for (let sheetIdx = 0; sheetIdx < cardPages; sheetIdx++) {
        const cardStartIndex = sheetIdx * cardsPerPage;
        const cardCount = Math.min(cardsPerPage, totalCards - cardStartIndex);
        pushPage({ kind: 'card-back', sheetIndex: sheetIdx, cardStartIndex, cardCount });
        backPages += 1;
      }
    }
  }

  if (config.includeTokensSheet) {
    if (config.interleaveBacksForDuplex && pages.length % 2 === 1) {
      pushPage({ kind: 'duplex-blank', variant: 'plain' });
    }
    pushPage({ kind: 'tokens-front' });
    tokenPages += 1;
    if (config.includeTokenBacks) {
      pushPage({ kind: 'tokens-back' });
      tokenPages += 1;
    } else if (config.interleaveBacksForDuplex && config.includeRulesPage) {
      pushPage({ kind: 'duplex-blank', variant: 'plain' });
    }
  }

  if (config.includeRulesPage) {
    if (config.interleaveBacksForDuplex && pages.length % 2 === 1) {
      pushPage({ kind: 'duplex-blank', variant: 'plain' });
    }
    for (let r = 1; r <= RULEBOOK_PAGE_COUNT; r++) {
      pushPage({ kind: 'rules', rulePage: r as 1 | 2 | 3 | 4 | 5 | 6 });
      rulesPages += 1;
    }
  }

  return {
    paper,
    marginMm,
    slotsPerPage,
    cardsPerPage,
    guidePages,
    coverPages,
    cardPages,
    backPages,
    tokenPages,
    rulesPages,
    totalPages: pages.length,
    pages,
  };
}

function formatPageRange(pageNumbers: number[]): string {
  if (pageNumbers.length === 0) return '';
  if (pageNumbers.length === 1) return `Page ${pageNumbers[0]}`;
  return `Pages ${pageNumbers[0]}–${pageNumbers[pageNumbers.length - 1]}`;
}

/**
 * Generates exact, dynamic printing, cutting & token assembly instructions for Page 1
 * tailored to the active PDF page plan (Automatic Duplex vs. Single-Sided / Manual Feed).
 */
export function buildPrintingInstructions(
  plan: SheetPlan,
  config: PrintConfig,
  totalCards: number,
): PrintingInstructionsGuide {
  const coverPageNum = plan.pages.find((p) => p.kind === 'cover')?.pageNumber;
  const cardFrontPages = plan.pages
    .filter((p): p is Extract<PdfPageDescriptor, { kind: 'card-front' }> => p.kind === 'card-front')
    .map((p) => p.pageNumber);
  const cardBackPages = plan.pages
    .filter((p): p is Extract<PdfPageDescriptor, { kind: 'card-back' }> => p.kind === 'card-back')
    .map((p) => p.pageNumber);
  const tokenFrontPage = plan.pages.find((p) => p.kind === 'tokens-front')?.pageNumber;
  const tokenBackPage = plan.pages.find((p) => p.kind === 'tokens-back')?.pageNumber;
  const rulePageNumbers = plan.pages
    .filter((p): p is Extract<PdfPageDescriptor, { kind: 'rules' }> => p.kind === 'rules')
    .map((p) => p.pageNumber);

  const paperLabel = config.paperSize === 'a4' ? 'A4' : 'US Letter';
  const layoutLabel = config.layoutMode === 'spaced' ? 'Spaced Gutters' : 'Honeycomb Tight';
  const sheetSummary = `${totalCards} Cards · ${config.cardDiameterMm} mm Hex · ${paperLabel} · ${layoutLabel} · ${plan.totalPages} Total Pages`;
  const quickSettings =
    'Scale: 100% / Actual Size (no "Fit to Page")  ·  Duplex: Long Edge  ·  Cards & Tokens: Thick Cardstock (250–300 gsm)';

  const cuttingAndTokensNotes: PrintingInstructionStep[] = [
    {
      lead: 'Paper Stock & Scale:',
      body: `Always print at 100% / Actual Size (never "Fit to Page") so every hexagon measures an exact true-scale width. For playable card and token sheets, print on thick, cardboard-like sheets (250–300 gsm heavy matte cardstock / thin carton paper) if available so tiles feel sturdy and opaque—otherwise print on regular paper and glue onto thin cardboard or use sleeves. Use standard 90–120 gsm paper for the keepable cover and ${RULEBOOK_PAGE_COUNT}-page rulebook.`,
    },
    {
      lead: 'Cutting Geometry:',
      body:
        (config.layoutMode === 'spaced'
          ? 'Cards are laid out with 3 mm spaced gutters—ideal for crisp scissor cutting. Follow the outer dark hexagonal borders and corner cut ticks.'
          : 'Cards are arranged in a tight honeycomb tessellation with doubled borders along every touching seam—cut straight down the center hairline of each shared seam so every card edge keeps a full uniform border.') +
        (config.forgivingBackBleed && (config.includeCardBacks || config.includeTokenBacks)
          ? ' Always cut from the front side: backs use Forgiving Back Bleed (+4 mm continuous parchment on cards with slightly inset borderless artwork, +1.1 mm color bleed on tokens, no outer back frames) so up to 4 mm of home-printer shift or tray skew stays completely invisible.'
          : ''),
    },
    {
      lead: 'Game Tokens & Tie-Breaker:',
      body: 'The 88-token sheet supplies 48 player markers (4 botanical colors × 12) for Honeycomb Territory claims, Silent Pollination signals, Wilt markers, and Autumn Containment seals; 36 point chits (+1, +4, +9, +10 Ring); and 4 special mode markers (1st Player, Chain Head, Golden Center, Bloom +8). In competitive modes, tied scores are broken by most +9/+4 bonuses.',
    },
  ];

  if (config.interleaveBacksForDuplex) {
    const firstGameContentPage = config.includePrintGuide ? 3 : 1;
    const gamePhysicalSheets = Math.ceil((plan.totalPages - firstGameContentPage + 1) / 2);
    const cardAndTokenPages = [
      ...cardFrontPages,
      ...cardBackPages,
      ...(tokenFrontPage ? [tokenFrontPage] : []),
      ...(tokenBackPage ? [tokenBackPage] : []),
    ].sort((a, b) => a - b);

    const steps: PrintingInstructionStep[] = [
      {
        lead: `Direct Auto-Duplex Print (Pages ${firstGameContentPage}–${plan.totalPages}):`,
        body: `This PDF is pre-ordered for automatic double-sided printers (${gamePhysicalSheets} playable sheets). To skip printing this instruction sheet, print Pages ${firstGameContentPage}–${plan.totalPages} double-sided with Flip on Long Edge and 100% / Actual Size—every card and token front is followed directly by its horizontally mirrored back.`,
      },
    ];

    if (coverPageNum) {
      steps.push({
        lead: `Keepable Cover Sheet (Pages ${coverPageNum}–${coverPageNum + 1}):`,
        body: `Page ${coverPageNum} is the illustrated Hexarium cover sheet and Page ${coverPageNum + 1} is its matching blank bordered back so the cover prints cleanly as a standalone keepsake sheet.`,
      });
    }

    if (cardAndTokenPages.length > 0 && rulePageNumbers.length > 0) {
      steps.push({
        lead: 'Recommended Thick Cardstock vs. Regular Paper Split:',
        body: `Print the playable cards and tokens (${formatPageRange(cardAndTokenPages)}) double-sided on thick cardboard-like sheets (250–300 gsm heavy matte cardstock, if available), and print the cover${
          coverPageNum ? ` (Pages ${coverPageNum}–${coverPageNum + 1})` : ''
        } and rulebook (${formatPageRange(rulePageNumbers)}) double-sided on regular paper.`,
      });
    } else if (cardAndTokenPages.length > 0) {
      steps.push({
        lead: 'Recommended Paper Stock:',
        body: `Print ${formatPageRange(cardAndTokenPages)} double-sided on thick cardboard-like sheets (250–300 gsm heavy matte cardstock, if available, Flip on Long Edge) for sturdy, opaque cards and tokens.`,
      });
    }

    return {
      heading: 'Printing & Assembly Guide — Automatic Duplex Edition',
      modeBadge: 'Auto-Duplex Interleaved',
      quickSettings,
      steps,
      cuttingAndTokensNotes,
      sheetSummary,
    };
  }

  // Manual Single-Sided / Compact Mode
  const isShortEdgeFlip = config.backFlipMode === 'short-edge';
  const manualQuickSettings = isShortEdgeFlip
    ? 'Scale: 100% / Actual Size (no "Fit to Page")  ·  Backs: Pre-Flipped 180° (Same-Position Reload)  ·  Cards & Tokens: Thick Cardstock (250–300 gsm)'
    : quickSettings;
  const steps: PrintingInstructionStep[] = [];

  if (coverPageNum) {
    steps.push({
      lead: `Keepable Cover Page (Page ${coverPageNum}):`,
      body: `Print Page ${coverPageNum} single-sided on presentation paper or light cardstock to keep as your game box cover or binder sheet (skip Page 1 when printing).`,
    });
  }

  steps.push({
    lead: `Print Bloom Card Fronts (${formatPageRange(cardFrontPages)}):`,
    body: `Print ${formatPageRange(cardFrontPages)} (${plan.cardPages} ${
      plan.cardPages === 1 ? 'sheet' : 'sheets'
    }) single-sided at 100% / Actual Size (disable "Fit to Page") on thick cardboard-like sheets (250–300 gsm heavy matte cardstock, if available).`,
  });

  if (cardBackPages.length > 0) {
    steps.push({
      lead: isShortEdgeFlip
        ? `Reload Same-Position & Print Flipped Foliage Backs (${formatPageRange(cardBackPages)}):`
        : `Reload & Print Matching Foliage Card Backs (${formatPageRange(cardBackPages)}):`,
      body: isShortEdgeFlip
        ? `All foliage back pages are pre-flipped 180° for non-duplex printers that print upside-down on the lower side when reloaded straight back in. Place your printed Bloom front sheets back into the tray in the exact same position without rotating them (Sheet 1 first) and print ${formatPageRange(cardBackPages)} once each so Back Sheet 1 aligns behind Front Sheet 1, Back Sheet 2 behind Front Sheet 2, and so on.`
        : `Each card has its own mirrored foliage back aligned to its flowers. Reload those ${plan.cardPages} printed Bloom front sheets in the same sheet order (Sheet 1 first—verify face/top direction with the 1-Sheet Reload Test below) and print ${formatPageRange(cardBackPages)} once each so Back Sheet 1 prints onto Front Sheet 1, Back Sheet 2 onto Front Sheet 2, and so on.`,
    });
  }

  if (tokenFrontPage && tokenBackPage) {
    steps.push({
      lead: `Print Double-Sided Game Tokens (Pages ${tokenFrontPage} & ${tokenBackPage}):`,
      body: isShortEdgeFlip
        ? `Print Page ${tokenFrontPage} (Tokens Front) on thick cardboard-like cardstock (if available), place the sheet straight back into the tray in the exact same position without rotating, and print Page ${tokenBackPage} (Tokens Back, pre-flipped 180°) 1 time so all 88 tokens align identically on both sides.`
        : `Print Page ${tokenFrontPage} (Tokens Front) on thick cardboard-like cardstock (if available), reload that sheet using the same orientation verified in the 1-Sheet Reload Test, and print Page ${tokenBackPage} (Tokens Back) 1 time so every token displays identical artwork on both sides.`,
    });
  } else if (tokenFrontPage) {
    steps.push({
      lead: `Print Game Tokens (Page ${tokenFrontPage}):`,
      body: `Print Page ${tokenFrontPage} single-sided on thick cardboard-like cardstock (250–300 gsm, if available) and cut out all 88 hexagonal tokens.`,
    });
  }

  if (rulePageNumbers.length > 0) {
    const duplexRuleSheets = Math.ceil(rulePageNumbers.length / 2);
    steps.push({
      lead: `Print Rulebook (${formatPageRange(rulePageNumbers)}):`,
      body: `Print ${formatPageRange(rulePageNumbers)} on regular office paper (double-sided on ${duplexRuleSheets} sheets, or single-sided).`,
    });
  }

  const manualNotes: PrintingInstructionStep[] =
    cardBackPages.length > 0 || tokenBackPage
      ? [
          {
            lead: 'Manual Reload Orientation (1-Sheet Test):',
            body: isShortEdgeFlip
              ? `This PDF is pre-flipped 180° for non-duplex printers that print upside-down on the underside when reloaded in the exact same position. Test once on plain paper: print Page ${
                  cardFrontPages[0] ?? 3
                }, put it straight back into the tray in the exact same position, and print Page ${
                  cardBackPages[0] ?? tokenBackPage ?? 7
                }. Hold it up to a light: (a) Cards and flowers align directly behind their matching leaves — reload your real stack the exact same way; (b) Printed on the same side instead of the blank back — flip the stack over left-to-right before reloading; (c) Printed on the blank back, but cards are upside-down/mismatched top-to-bottom — switch Print Mode to "Manual Upright" in Print Sheets (or rotate the stack 180° in the tray).`
              : `Paper paths vary by printer (bottom tray vs. rear feeder, face-up vs. face-down). Before using card stock, test on 1 plain sheet: print Page ${
                  cardFrontPages[0] ?? 3
                }, reload the sheet directly as it came out, and print Page ${
                  cardBackPages[0] ?? tokenBackPage ?? 7
                }. Hold it up to a light and compare the top headers: (a) Aligned on opposite sides with both headers at the top — reload your real stack the exact same way; (b) Printed on the same side with both headers at the top — turn the stack over left-to-right (flip along the long edge); (c) On the blank back, but upside-down on the lower side — switch Print Mode to "Manual Flip" (default) or rotate the stack 180° in the tray; (d) Same side AND upside-down — flip the stack top-to-bottom (along the short edge).`,
          },
          ...cuttingAndTokensNotes,
        ]
      : cuttingAndTokensNotes;

  return {
    heading: isShortEdgeFlip
      ? 'Printing & Assembly Guide — Manual Same-Position Reload'
      : 'Printing & Assembly Guide — Manual Double-Sided Edition',
    modeBadge: isShortEdgeFlip ? 'Manual · Flipped Backs (180°)' : 'Single-Sided / Manual Feed',
    quickSettings: manualQuickSettings,
    steps,
    cuttingAndTokensNotes: manualNotes,
    sheetSummary,
  };
}
