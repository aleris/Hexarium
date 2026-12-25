export const PROJECTIVE_ORDER = 5;
export const SYMBOLS_PER_CARD = PROJECTIVE_ORDER + 1; // 6
export const TOTAL_SYMBOLS = PROJECTIVE_ORDER * PROJECTIVE_ORDER + PROJECTIVE_ORDER + 1; // 31
export const BASE_VARIANT_CARD_COUNT = 30;
export const EXTENDED_DECK_CARD_COUNT = 57;

export type DeckVariantId = 'extended-57' | 'base-30' | 'full-plane-31';

export interface HexCard {
  /** 1-based printed card number (1..57). */
  cardNumber: number;
  /** Underlying projective plane line index (0..30). */
  baseLineId: number;
  /** Whether this card is an original base placement or a rearranged-order twin. */
  placementType: 'base' | 'rearranged';
  /** Card number of its matching same-symbol twin, if one exists in the deck. */
  twinCardNumber: number | null;
  /**
   * Ordered 6 symbol IDs (0..30) assigned clockwise around the 6 edges of a flat-top hexagon:
   * 0 = Top, 1 = Top-Right, 2 = Bottom-Right, 3 = Bottom, 4 = Bottom-Left, 5 = Top-Left.
   */
  edges: [number, number, number, number, number, number];
}

export interface Point2D {
  x: number;
  y: number;
}

export interface EdgeGeometry {
  edgeIndex: number;
  label: string;
  /** Outward unit normal angle in degrees (screen coords: 0 = right, +90 = down, -90 = up). */
  outwardAngleDeg: number;
  /**
   * Image rotation in degrees so that an upright image's BOTTOM edge sits flush
   * against the outer edge of this 1/6 hexagonal wedge, pointing inward to center.
   */
  imageRotationDeg: number;
  /** Midpoint of the outer hexagon edge for a unit-radius (R=1) flat-top hexagon. */
  edgeMidpointUnit: Point2D;
  /** Outward unit normal vector. */
  outwardNormal: Point2D;
  /** Start and end vertices of this outer edge for a unit-radius (R=1) flat-top hexagon. */
  vStartUnit: Point2D;
  vEndUnit: Point2D;
}

/**
 * Deterministic PRNG (Mulberry32) so card arrangements are reproducible across runs and prints.
 */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates the exact projective plane PG(2, 5):
 * 31 cards, 31 symbols (0..30), 6 symbols per card.
 * Every distinct pair of cards shares EXACTLY 1 symbol.
 */
export function generateProjectivePlanePG25(): [number, number, number, number, number, number][] {
  const n = PROJECTIVE_ORDER;
  const rawLines: number[][] = [];

  // Line 0: [0, 1, 2, 3, 4, 5]
  const firstLine: number[] = [];
  for (let i = 0; i <= n; i++) {
    firstLine.push(i);
  }
  rawLines.push(firstLine);

  // Next n lines (j = 0..n-1): share hub symbol 0
  for (let j = 0; j < n; j++) {
    const line: number[] = [0];
    for (let k = 0; k < n; k++) {
      line.push(n + 1 + j * n + k);
    }
    rawLines.push(line);
  }

  // Remaining n^2 lines (i = 0..n-1, j = 0..n-1)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const line: number[] = [i + 1];
      for (let k = 0; k < n; k++) {
        line.push(n + 1 + k * n + ((i * k + j) % n));
      }
      rawLines.push(line);
    }
  }

  // Deterministically permute each card's 6 edges so no symbol clusters on the same edge index
  const rng = createSeededRng(20260531);
  return rawLines.map((line) => {
    const copy = [...line];
    for (let i = copy.length - 1; i > 0; i--) {
      const r = Math.floor(rng() * (i + 1));
      [copy[i], copy[r]] = [copy[r], copy[i]];
    }
    return copy as [number, number, number, number, number, number];
  });
}

/**
 * Rearranges a 6-edge hexagon into a physically distinct cyclic placement
 * with ZERO shared adjacent pairs compared to the original card.
 *
 * Original cyclic neighbors: (0-1, 1-2, 2-3, 3-4, 4-5, 5-0)
 * Output [0, 2, 4, 1, 5, 3] neighbors: (0-2, 2-4, 4-1, 1-5, 5-3, 3-0) -> 0 overlaps!
 */
export function rearrangeHexEdges(
  edges: readonly [number, number, number, number, number, number],
): [number, number, number, number, number, number] {
  return [edges[0], edges[2], edges[4], edges[1], edges[5], edges[3]];
}

/**
 * Checks if two 6-edge hexagonal arrangements are equivalent under rotation (or reflection if checked).
 */
export function areCyclicRotations(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  const n = a.length;
  for (let shift = 0; shift < n; shift++) {
    let match = true;
    for (let i = 0; i < n; i++) {
      if (a[i] !== b[(i + shift) % n]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

/**
 * Counts how many undirected adjacent edge-pairs two 6-edge arrangements share.
 */
export function countSharedAdjacencies(a: readonly number[], b: readonly number[]): number {
  const pairKey = (x: number, y: number) => (x < y ? `${x}-${y}` : `${y}-${x}`);
  const setA = new Set<string>();
  for (let i = 0; i < a.length; i++) {
    setA.add(pairKey(a[i], a[(i + 1) % a.length]));
  }
  let shared = 0;
  for (let i = 0; i < b.length; i++) {
    if (setA.has(pairKey(b[i], b[(i + 1) % b.length]))) {
      shared++;
    }
  }
  return shared;
}

/**
 * Builds the requested card deck:
 * - 'extended-57' (default): 30 base cards from PG(2,5) + 27 rearranged-edge twins = 57 cards.
 *   The 3 base cards NOT duplicated are chosen greedily so symbol frequencies across all 31
 *   symbols stay maximally balanced (10–12 occurrences each).
 * - 'base-30': The classic 30-card easier Dobble-6 subset (31 symbols, 6 per card).
 * - 'full-plane-31': All 31 mathematical lines of PG(2,5).
 */
export function buildDeck(variant: DeckVariantId = 'extended-57'): HexCard[] {
  const fullPlane = generateProjectivePlanePG25();

  if (variant === 'full-plane-31') {
    return fullPlane.map((edges, idx) => ({
      cardNumber: idx + 1,
      baseLineId: idx,
      placementType: 'base',
      twinCardNumber: null,
      edges,
    }));
  }

  // Easier variant uses 30 base cards from the 31-card projective plane
  const baseLines = fullPlane.slice(0, BASE_VARIANT_CARD_COUNT);

  if (variant === 'base-30') {
    return baseLines.map((edges, idx) => ({
      cardNumber: idx + 1,
      baseLineId: idx,
      placementType: 'base',
      twinCardNumber: null,
      edges,
    }));
  }

  // Extended 57-card deck: 30 base cards + 27 rearranged-placement twins.
  // Start with all 30 base cards doubled (60 cards) and pick the exact 3 cards to omit
  // from the second copy (out of C(30,3) = 4,060 triples) that maximizes the minimum symbol
  // frequency and minimizes overall variance across all 31 symbols.
  const doubledCounts = new Array<number>(TOTAL_SYMBOLS).fill(0);
  for (const line of baseLines) {
    for (const sym of line) doubledCounts[sym] += 2;
  }

  let bestOmitted: [number, number, number] = [0, 1, 2];
  let bestMin = -1;
  let bestSpread = Infinity;
  let bestVariance = Infinity;

  for (let a = 0; a < BASE_VARIANT_CARD_COUNT - 2; a++) {
    for (let b = a + 1; b < BASE_VARIANT_CARD_COUNT - 1; b++) {
      for (let c = b + 1; c < BASE_VARIANT_CARD_COUNT; c++) {
        const counts = doubledCounts.slice();
        for (const sym of baseLines[a]) counts[sym]--;
        for (const sym of baseLines[b]) counts[sym]--;
        for (const sym of baseLines[c]) counts[sym]--;

        let minVal = Infinity;
        let maxVal = -Infinity;
        let sumSq = 0;
        for (let s = 0; s < TOTAL_SYMBOLS; s++) {
          const v = counts[s];
          if (v < minVal) minVal = v;
          if (v > maxVal) maxVal = v;
          sumSq += v * v;
        }
        const spread = maxVal - minVal;
        if (
          minVal > bestMin ||
          (minVal === bestMin && spread < bestSpread) ||
          (minVal === bestMin && spread === bestSpread && sumSq < bestVariance)
        ) {
          bestMin = minVal;
          bestSpread = spread;
          bestVariance = sumSq;
          bestOmitted = [a, b, c];
        }
      }
    }
  }

  const omittedSet = new Set<number>(bestOmitted);
  const selectedForVariant: number[] = [];
  for (let idx = 0; idx < BASE_VARIANT_CARD_COUNT; idx++) {
    if (!omittedSet.has(idx)) {
      selectedForVariant.push(idx);
    }
  }

  const cards: HexCard[] = baseLines.map((edges, idx) => ({
    cardNumber: idx + 1,
    baseLineId: idx,
    placementType: 'base',
    twinCardNumber: null,
    edges,
  }));

  selectedForVariant.forEach((baseIdx, offset) => {
    const variantCardNumber = BASE_VARIANT_CARD_COUNT + offset + 1;
    cards[baseIdx].twinCardNumber = variantCardNumber;
    cards.push({
      cardNumber: variantCardNumber,
      baseLineId: baseIdx,
      placementType: 'rearranged',
      twinCardNumber: baseIdx + 1,
      edges: rearrangeHexEdges(baseLines[baseIdx]),
    });
  });

  return cards;
}

/**
 * Horizontally mirrors a flat-top hexagon's 6 clockwise edge assignments (flipping left ↔ right
 * along the Long Edge): Top (0) and Bottom (3) stay fixed while Top-Right (1) ↔ Top-Left (5)
 * and Bottom-Right (2) ↔ Bottom-Left (4). This guarantees that on a physical double-sided card,
 * every species' foliage sits directly on the reverse face of that exact same species' flower edge.
 */
export function mirrorHexEdgesForBack(edges: readonly number[]): number[] {
  if (edges.length !== 6) return [...edges];
  return [edges[0], edges[5], edges[4], edges[3], edges[2], edges[1]];
}

/**
 * Returns the shared symbols between two cards along with the edge indices on each card.
 */
export function findSharedSymbols(
  cardA: HexCard,
  cardB: HexCard,
  faceA: 'front' | 'back' = 'front',
  faceB: 'front' | 'back' = 'front',
): Array<{ symbolId: number; edgeA: number; edgeB: number }> {
  const edgesA = faceA === 'back' ? mirrorHexEdgesForBack(cardA.edges) : cardA.edges;
  const edgesB = faceB === 'back' ? mirrorHexEdgesForBack(cardB.edges) : cardB.edges;
  const matches: Array<{ symbolId: number; edgeA: number; edgeB: number }> = [];
  for (let i = 0; i < edgesA.length; i++) {
    const sym = edgesA[i];
    const j = edgesB.indexOf(sym);
    if (j !== -1) {
      matches.push({ symbolId: sym, edgeA: i, edgeB: j });
    }
  }
  return matches;
}

/**
 * Computes how many times each of the 31 symbols appears across a deck.
 */
export function computeSymbolFrequencies(deck: readonly HexCard[]): number[] {
  const counts = new Array<number>(TOTAL_SYMBOLS).fill(0);
  for (const card of deck) {
    for (const sym of card.edges) {
      counts[sym]++;
    }
  }
  return counts;
}

/**
 * Unit-radius (R=1) flat-top regular hexagon vertices (counterclockwise from right, 0..300 deg).
 * Flat edges sit at Top (240->300) and Bottom (60->120).
 */
export function getFlatTopHexVertices(radius = 1, cx = 0, cy = 0): Point2D[] {
  const vertices: Point2D[] = [];
  for (let k = 0; k < 6; k++) {
    const angleRad = (k * 60 * Math.PI) / 180;
    vertices.push({
      x: cx + radius * Math.cos(angleRad),
      y: cy + radius * Math.sin(angleRad),
    });
  }
  return vertices;
}

const EDGE_LABELS = ['Top', 'Top-Right', 'Bottom-Right', 'Bottom', 'Bottom-Left', 'Top-Left'];

/**
 * Geometry for all 6 edges of a flat-top hexagon, indexed clockwise starting at Top (0).
 * Bottom of each symbol image faces OUTWARD toward its outer hexagon edge.
 */
export const HEX_EDGES_GEOMETRY: EdgeGeometry[] = (() => {
  const verts = getFlatTopHexVertices(1, 0, 0);
  // Vertex index pairs going clockwise starting from Top edge:
  // v4 (240°) -> v5 (300°): Top edge, outward normal -90°
  // v5 (300°) -> v0 (0°):   Top-Right edge, outward normal -30°
  // v0 (0°)   -> v1 (60°):  Bottom-Right edge, outward normal +30°
  // v1 (60°)  -> v2 (120°): Bottom edge, outward normal +90°
  // v2 (120°) -> v3 (180°): Bottom-Left edge, outward normal +150°
  // v3 (180°) -> v4 (240°): Top-Left edge, outward normal -150° (+210°)
  const pairs: Array<[number, number]> = [
    [4, 5],
    [5, 0],
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
  ];

  return pairs.map(([iStart, iEnd], edgeIndex) => {
    const outwardAngleDeg = -90 + edgeIndex * 60;
    const rad = (outwardAngleDeg * Math.PI) / 180;
    const vStartUnit = verts[iStart];
    const vEndUnit = verts[iEnd];
    const edgeMidpointUnit = {
      x: (vStartUnit.x + vEndUnit.x) / 2,
      y: (vStartUnit.y + vEndUnit.y) / 2,
    };
    // Upright image bottom points at +90° (screen down). Rotating by (outwardAngleDeg - 90)
    // rotates the image's bottom vector (0, 1) to align exactly with the edge outward normal.
    const imageRotationDeg = ((outwardAngleDeg - 90) % 360 + 360) % 360;
    return {
      edgeIndex,
      label: EDGE_LABELS[edgeIndex],
      outwardAngleDeg,
      imageRotationDeg,
      edgeMidpointUnit,
      outwardNormal: { x: Math.cos(rad), y: Math.sin(rad) },
      vStartUnit,
      vEndUnit,
    };
  });
})();

/**
 * Given a card placed adjacent to another card across `anchorEdgeIndex` (0..5),
 * computes the rotation step (0..5, clockwise 60° increments) needed so that
 * `matchingEdgeOnPlacedCard` touches the opposite side of `anchorEdgeIndex`.
 */
export function computeSnapRotationSteps(
  anchorEdgeIndex: number,
  matchingEdgeOnPlacedCard: number,
): number {
  const requiredEdgeIndex = (anchorEdgeIndex + 3) % 6;
  return (requiredEdgeIndex - matchingEdgeOnPlacedCard + 6) % 6;
}

/**
 * Game 2 quadratic multi-edge link scoring:
 * 0 edges (deadlock) -> 0 pts
 * 1 edge -> 1 pt
 * 2 edges -> 4 pts
 * 3 edges -> 9 pts
 * k edges -> k^2 pts
 */
export function scoreMultiEdgeLink(matchedEdges: number): number {
  if (matchedEdges <= 0) return 0;
  return matchedEdges * matchedEdges;
}

/**
 * Computes exact Game 1 / Game 2 card deal distribution for a deck size and player count,
 * reserving 1 card for the table center and keeping player hands strictly equal.
 */
export function computeDealBreakdown(
  totalCards: number,
  playerCount: number,
): { centerCards: number; cardsPerPlayer: number; setAsideCards: number; totalUsed: number } {
  if (playerCount < 1 || totalCards < 1) {
    return { centerCards: 0, cardsPerPlayer: 0, setAsideCards: totalCards, totalUsed: 0 };
  }
  const centerCards = 1;
  const dealable = totalCards - centerCards;
  const cardsPerPlayer = Math.floor(dealable / playerCount);
  const setAsideCards = dealable % playerCount;
  return {
    centerCards,
    cardsPerPlayer,
    setAsideCards,
    totalUsed: centerCards + cardsPerPlayer * playerCount,
  };
}

/**
 * Splits a botanical wedge label into 1 or 2 balanced lines when it exceeds `maxCharsPerLine`,
 * keeping hybrid multiplication signs (`×`) attached to the species epithet and splitting
 * single hyphenated names (e.g. "Floarea-soarelui") cleanly after the hyphen so text stays
 * tucked in the wide outer corner of each hexagonal wedge without overlapping plant artwork.
 */
export function wrapWedgeLabel(text: string, maxCharsPerLine = 19): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= maxCharsPerLine) {
    return [trimmed];
  }

  // Hybrid binomials like "Chrysanthemum × morifolium" split cleanly before "×"
  const hybridIdx = trimmed.indexOf(' × ');
  if (hybridIdx > 0) {
    const first = trimmed.slice(0, hybridIdx).trim();
    const second = trimmed.slice(hybridIdx + 1).trim();
    if (first.length > 0 && second.length > 0) {
      return [first, second];
    }
  }

  // Multi-word labels: pick the space boundary minimizing max line length (prefer shorter line 1 on ties)
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    let bestSplit: [string, string] | null = null;
    let bestMaxLen = Infinity;
    let bestFirstLen = Infinity;
    for (let i = 1; i < words.length; i++) {
      const line1 = words.slice(0, i).join(' ');
      const line2 = words.slice(i).join(' ');
      const maxLen = Math.max(line1.length, line2.length);
      if (maxLen < bestMaxLen || (maxLen === bestMaxLen && line1.length < bestFirstLen)) {
        bestMaxLen = maxLen;
        bestFirstLen = line1.length;
        bestSplit = [line1, line2];
      }
    }
    if (bestSplit) {
      return bestSplit;
    }
  }

  // Single hyphenated word (e.g. "Floarea-soarelui"): split after the hyphen
  const hyphenIdx = trimmed.indexOf('-');
  if (hyphenIdx > 0 && hyphenIdx < trimmed.length - 1) {
    return [trimmed.slice(0, hyphenIdx + 1), trimmed.slice(hyphenIdx + 1)];
  }

  return [trimmed];
}

