import { HEX_EDGES_GEOMETRY } from './deckMath';

export type GameDiagramId =
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | '11'
  | '12';

export type DiagramHexKind =
  | 'card'
  | 'foliage'
  | 'active'
  | 'empty'
  | 'emptyAlert'
  | 'decay'
  | 'ring0'
  | 'ring1'
  | 'ring2'
  | 'terracottaCard';

export interface DiagramHex {
  cx: number;
  cy: number;
  r: number;
  kind: DiagramHexKind;
  label?: string;
  sublabel?: string;
  showWedges?: boolean;
}

export interface DiagramSeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Midpoint + outward unit normal for optional matched-symbol pair dots */
  mx: number;
  my: number;
  nx: number;
  ny: number;
  emphasis: 'primary' | 'secondary' | 'dashed';
  showMatchDots?: boolean;
}

export interface DiagramToken {
  cx: number;
  cy: number;
  r: number;
  fill: string;
  stroke: string;
  textColor: string;
  label?: string;
  dimmed?: boolean;
}

export interface DiagramArrow {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Optional quadratic Bezier control point */
  qx?: number;
  qy?: number;
  color: string;
  dashed?: boolean;
}

export interface DiagramText {
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  bold?: boolean;
  align?: 'start' | 'middle' | 'end';
}

export interface DiagramDivider {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface GameDiagramSpec {
  id: GameDiagramId;
  title: string;
  caption: string;
  ariaLabel: string;
  width: number;
  height: number;
  hexes: DiagramHex[];
  seams: DiagramSeam[];
  tokens: DiagramToken[];
  arrows: DiagramArrow[];
  texts: DiagramText[];
  dividers?: DiagramDivider[];
}

const SQRT3 = Math.sqrt(3);

export const DIAGRAM_WIDTH = 260;
export const DIAGRAM_HEIGHT = 112;

/** Converts flat-top axial hex coordinates (q, r) to screen (cx, cy). */
export function axialToXY(
  originX: number,
  originY: number,
  radius: number,
  q: number,
  r: number,
): { x: number; y: number } {
  return {
    x: originX + radius * 1.5 * q,
    y: originY + radius * SQRT3 * (r + q / 2),
  };
}

/**
 * Computes the exact shared edge segment on hex (q, r) along `edgeIndex` (0..5),
 * using the same clockwise flat-top edge convention as HEX_EDGES_GEOMETRY.
 */
function buildSeamOnEdge(
  originX: number,
  originY: number,
  radius: number,
  q: number,
  r: number,
  edgeIndex: number,
  emphasis: DiagramSeam['emphasis'],
  showMatchDots = false,
): DiagramSeam {
  const { x: cx, y: cy } = axialToXY(originX, originY, radius, q, r);
  const edge = HEX_EDGES_GEOMETRY[edgeIndex];
  const x1 = cx + edge.vStartUnit.x * radius;
  const y1 = cy + edge.vStartUnit.y * radius;
  const x2 = cx + edge.vEndUnit.x * radius;
  const y2 = cy + edge.vEndUnit.y * radius;
  return {
    x1,
    y1,
    x2,
    y2,
    mx: (x1 + x2) / 2,
    my: (y1 + y2) / 2,
    nx: edge.outwardNormal.x,
    ny: edge.outwardNormal.y,
    emphasis,
    showMatchDots,
  };
}

function buildGame01Diagram(): GameDiagramSpec {
  const ox = 46;
  const oy = 46;
  const r = 17.5;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: kind !== 'empty' };
  };

  return {
    id: '01',
    title: 'Simultaneous Edge Match Example',
    caption:
      'Race to snap any of your 3 face-up cards onto a matching open edge on the table, then immediately flip a replacement from your stash.',
    ariaLabel:
      'Diagram for Game 01 Real-Time Hex Race showing a 3-card table cluster and a player snapping one of 3 face-up cards onto a matching open edge',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes: [
      h(0, 0, 'card'),
      h(0, 1, 'card'),
      h(1, 0, 'card'),
      h(1, -1, 'active', 'MATCH'),
      // Player's 3 face-up cards + face-down stash on the right
      { cx: 164, cy: 40, r: 14, kind: 'active', label: 'PLAY', showWedges: true },
      { cx: 199, cy: 40, r: 14, kind: 'card', showWedges: true },
      { cx: 234, cy: 40, r: 14, kind: 'card', showWedges: true },
      { cx: 199, cy: 80, r: 13.5, kind: 'decay', label: 'STASH' },
    ],
    seams: [
      buildSeamOnEdge(ox, oy, r, 0, 0, 3, 'secondary'),
      buildSeamOnEdge(ox, oy, r, 0, 0, 2, 'secondary'),
      buildSeamOnEdge(ox, oy, r, 0, 1, 1, 'secondary'),
      // Active match seam between (0,0) Top-Right and (1,-1) Bottom-Left
      buildSeamOnEdge(ox, oy, r, 0, 0, 1, 'primary', true),
    ],
    tokens: [],
    arrows: [
      // Snap arrow from player's PLAY card onto open matching edge
      { x1: 149, y1: 35, x2: 92, y2: 31, qx: 120, qy: 16, color: '#173B2B' },
      // Refill arrow from stash up to face-up row
      { x1: 186, y1: 72, x2: 170, y2: 55, color: '#78716C', dashed: true },
    ],
    texts: [
      { x: 120, y: 15, text: 'Snap onto open edge', size: 6.5, color: '#173B2B', bold: true, align: 'middle' },
      { x: 58, y: 105, text: 'Growing Table Cluster', size: 6.8, color: '#57534E', bold: true, align: 'middle' },
      { x: 199, y: 17, text: 'Your 3 Face-Up Cards', size: 6.8, color: '#1C1917', bold: true, align: 'middle' },
      { x: 199, y: 105, text: 'Flip 1 from stash to refill', size: 6.2, color: '#57534E', align: 'middle' },
    ],
  };
}

function buildGame02Diagram(): GameDiagramSpec {
  // Left cluster: 2-Edge Pocket (+4)
  const oxL = 44;
  const oyL = 35;
  const rL = 17.5;
  const hL = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(oxL, oyL, rL, q, row);
    return { cx: p.x, cy: p.y, r: rL, kind, label, sublabel, showWedges: true };
  };

  // Right cluster: 3-Edge Bay (+9)
  const oxR = 186;
  const oyR = 52;
  const rR = 16.5;
  const hR = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(oxR, oyR, rR, q, row);
    return { cx: p.x, cy: p.y, r: rR, kind, label, sublabel, showWedges: true };
  };

  return {
    id: '02',
    title: 'Multi-Edge Pocket Scoring (+4 & +9)',
    caption:
      'Every touching edge must match. Closing a 2-edge pocket scores 4 points; fitting a card into a 3-sided bay scores 9 points.',
    ariaLabel:
      'Diagram for Game 02 Tactical Multi-Link comparing a 2-edge pocket worth 4 points with a 3-edge bay worth 9 points',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    dividers: [{ x1: 128, y1: 10, x2: 128, y2: 104 }],
    hexes: [
      // Left: 2-Edge Pocket
      hL(0, 0, 'card'),
      hL(0, 1, 'card'),
      hL(1, 0, 'active', '+4'),
      // Right: 3-Edge Bay
      hR(0, -1, 'card'),
      hR(1, -1, 'card'),
      hR(1, 0, 'card'),
      hR(0, 0, 'active', '+9'),
    ],
    seams: [
      // Left seams
      buildSeamOnEdge(oxL, oyL, rL, 0, 0, 3, 'secondary'),
      buildSeamOnEdge(oxL, oyL, rL, 0, 0, 2, 'primary', true),
      buildSeamOnEdge(oxL, oyL, rL, 0, 1, 1, 'primary', true),
      // Right seams (3 touching seams on (0,0))
      buildSeamOnEdge(oxR, oyR, rR, 0, -1, 2, 'secondary'),
      buildSeamOnEdge(oxR, oyR, rR, 1, -1, 3, 'secondary'),
      buildSeamOnEdge(oxR, oyR, rR, 0, 0, 0, 'primary', true),
      buildSeamOnEdge(oxR, oyR, rR, 0, 0, 1, 'primary', true),
      buildSeamOnEdge(oxR, oyR, rR, 0, 0, 2, 'primary', true),
    ],
    tokens: [],
    arrows: [
      { x1: 108, y1: 50, x2: 91, y2: 50, color: '#173B2B' },
      { x1: 147, y1: 52, x2: 166, y2: 52, color: '#173B2B' },
    ],
    texts: [
      { x: 64, y: 103, text: '2-Edge Pocket = +4 pts', size: 7, color: '#173B2B', bold: true, align: 'middle' },
      { x: 196, y: 103, text: '3-Edge Bay = +9 pts', size: 7, color: '#173B2B', bold: true, align: 'middle' },
    ],
  };
}

function buildGame03Diagram(): GameDiagramSpec {
  const ox = 72;
  const oy = 56;
  const r = 15.5;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: kind !== 'empty' };
  };

  return {
    id: '03',
    title: 'Courtyard Ring Enclosure (+10 Bonus)',
    caption:
      'Complete a closed ring of 6 matching cards around 1 empty center hex to drop a token inside and score an instant +10 Ring Bonus.',
    ariaLabel:
      'Diagram for Game 03 Honeycomb Territory showing 6 matching cards enclosing an empty central Courtyard hex claimed with a +10 token',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes: [
      h(0, 0, 'empty'),
      h(0, -1, 'card'),
      h(1, -1, 'card'),
      h(1, 0, 'active', '6th', '+4'),
      h(0, 1, 'card'),
      h(-1, 1, 'card'),
      h(-1, 0, 'card'),
    ],
    seams: [
      buildSeamOnEdge(ox, oy, r, 0, -1, 2, 'secondary'),
      buildSeamOnEdge(ox, oy, r, 1, -1, 3, 'primary', true),
      buildSeamOnEdge(ox, oy, r, 1, 0, 4, 'primary', true),
      buildSeamOnEdge(ox, oy, r, 0, 1, 5, 'secondary'),
      buildSeamOnEdge(ox, oy, r, -1, 1, 0, 'secondary'),
      buildSeamOnEdge(ox, oy, r, -1, 0, 1, 'secondary'),
    ],
    tokens: [
      // Claim token placed inside the empty center Courtyard
      { cx: ox, cy: oy, r: 9.2, fill: '#B44B2F', stroke: '#F0BFA8', textColor: '#FDF8F2', label: '+10' },
      // Legend Ring Bonus token
      { cx: 158, cy: 86, r: 9.5, fill: '#8B2E2B', stroke: '#E8B89A', textColor: '#FFF7F0', label: '+10' },
    ],
    arrows: [
      { x1: 126, y1: 80, x2: 112, y2: 75, color: '#173B2B' },
      { x1: 141, y1: 35, x2: 83, y2: 52, qx: 118, qy: 34, color: '#B44B2F', dashed: true },
    ],
    texts: [
      { x: 145, y: 24, text: 'Empty Courtyard Center', size: 7.2, color: '#173B2B', bold: true, align: 'start' },
      { x: 145, y: 36, text: '6 cards close the ring', size: 6.4, color: '#44403C', align: 'start' },
      { x: 145, y: 47, text: 'Drop your token inside', size: 6.4, color: '#44403C', align: 'start' },
      { x: 145, y: 58, text: 'No card may enter later', size: 6.2, color: '#78716C', align: 'start' },
      { x: 173, y: 84, text: 'Instant +10 Ring Bonus', size: 6.8, color: '#8B2E2B', bold: true, align: 'start' },
      { x: 173, y: 94, text: '+4 pts for 6th card (2-link)', size: 6.1, color: '#57534E', align: 'start' },
    ],
  };
}

function buildGame04Diagram(): GameDiagramSpec {
  const ox = 48;
  const oy = 40;
  const r = 15.2;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: kind !== 'empty' };
  };

  const p1 = axialToXY(ox, oy, r, 0, 0);
  const p2 = axialToXY(ox, oy, r, 1, -1);
  const p3 = axialToXY(ox, oy, r, 2, -1);
  const p4 = axialToXY(ox, oy, r, 2, 0);
  const p5 = axialToXY(ox, oy, r, 1, 1);

  return {
    id: '04',
    title: 'Curving Chain & Closing a Loop (+4)',
    caption:
      'Always attach to the active Chain Head. When your new tile touches both the Head and an earlier tile in the chain, you close a loop for +4 pts and 1 bonus turn.',
    ariaLabel:
      'Diagram for Game 04 Twin Blossom Chain showing tiles 1 through 5 curving around an open space and tile 6 closing the loop between tile 5 Head and tile 1',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes: [
      h(0, 0, 'card', '1'),
      h(1, -1, 'card', '2'),
      h(2, -1, 'card', '3'),
      h(2, 0, 'card', '4'),
      h(1, 1, 'card', '5'),
      h(0, 1, 'active', '6', '+4'),
    ],
    seams: [
      buildSeamOnEdge(ox, oy, r, 0, 0, 1, 'secondary'),
      buildSeamOnEdge(ox, oy, r, 1, -1, 2, 'secondary'),
      buildSeamOnEdge(ox, oy, r, 2, -1, 3, 'secondary'),
      buildSeamOnEdge(ox, oy, r, 2, 0, 4, 'secondary'),
      // Loop-closing 2 edges: Tile 6 (0,1) matching Head Tile 5 (1,1) AND older Tile 1 (0,0)
      buildSeamOnEdge(ox, oy, r, 0, 1, 2, 'primary', true),
      buildSeamOnEdge(ox, oy, r, 0, 1, 0, 'primary', true),
    ],
    tokens: [
      // Active Chain Head marker on Tile 5 (shifted slightly below center so "5" stays readable)
      { cx: p5.x + 11, cy: p5.y + 7, r: 8.4, fill: '#2B4C7E', stroke: '#AEC5E3', textColor: '#F4F7FC', label: 'HD' },
      // Legend HEAD marker
      { cx: 152, cy: 26, r: 8.5, fill: '#2B4C7E', stroke: '#AEC5E3', textColor: '#F4F7FC', label: 'HD' },
    ],
    arrows: [
      { x1: p1.x + 8, y1: p1.y - 5, x2: p2.x - 7, y2: p2.y + 4, color: '#78716C', dashed: true },
      { x1: p2.x + 8, y1: p2.y + 4, x2: p3.x - 7, y2: p3.y - 4, color: '#78716C', dashed: true },
      { x1: p3.x, y1: p3.y + 9, x2: p4.x, y2: p4.y - 9, color: '#78716C', dashed: true },
      { x1: p4.x - 8, y1: p4.y + 5, x2: p5.x + 7, y2: p5.y - 4, color: '#78716C', dashed: true },
      // Arrow bringing Tile 6 into the loop gap
      { x1: 22, y1: 72, x2: 32, y2: 68, color: '#173B2B' },
    ],
    texts: [
      { x: 165, y: 24, text: 'Chain Head Marker', size: 7, color: '#2B4C7E', bold: true, align: 'start' },
      { x: 165, y: 34, text: 'Sits on newest tile (5)', size: 6.1, color: '#57534E', align: 'start' },
      { x: 143, y: 55, text: 'Bridge Loop (Tile 6)', size: 7.2, color: '#173B2B', bold: true, align: 'start' },
      { x: 143, y: 67, text: 'Matches Head (5) + Tile (1)', size: 6.3, color: '#44403C', align: 'start' },
      { x: 143, y: 78, text: 'Score +4 pts & Bonus Turn', size: 6.4, color: '#173B2B', bold: true, align: 'start' },
      { x: 143, y: 90, text: 'Then move HEAD onto 6', size: 6.1, color: '#57534E', align: 'start' },
    ],
  };
}

function buildGame05Diagram(): GameDiagramSpec {
  const ox = 76;
  const oy = 56;
  const r = 10.6;
  const hexes: DiagramHex[] = [];

  // All 19 hexes of radius-2 Grand Hexagon
  for (let q = -2; q <= 2; q++) {
    for (let row = -2; row <= 2; row++) {
      const s = -q - row;
      const dist = Math.max(Math.abs(q), Math.abs(row), Math.abs(s));
      if (dist > 2) continue;
      const p = axialToXY(ox, oy, r, q, row);
      const kind: DiagramHexKind = dist === 0 ? 'ring0' : dist === 1 ? 'ring1' : 'ring2';
      hexes.push({
        cx: p.x,
        cy: p.y,
        r,
        kind,
        label: String(dist),
        showWedges: false,
      });
    }
  }

  // Highlight the 6 interior seams around Ring 0 + a couple of Ring 1 seams
  const seams: DiagramSeam[] = [
    buildSeamOnEdge(ox, oy, r, 0, 0, 0, 'primary'),
    buildSeamOnEdge(ox, oy, r, 0, 0, 1, 'primary'),
    buildSeamOnEdge(ox, oy, r, 0, 0, 2, 'primary'),
    buildSeamOnEdge(ox, oy, r, 0, 0, 3, 'primary'),
    buildSeamOnEdge(ox, oy, r, 0, 0, 4, 'primary'),
    buildSeamOnEdge(ox, oy, r, 0, 0, 5, 'primary'),
    buildSeamOnEdge(ox, oy, r, 0, -1, 2, 'secondary'),
    buildSeamOnEdge(ox, oy, r, 1, -1, 3, 'secondary'),
    buildSeamOnEdge(ox, oy, r, 1, 0, 4, 'secondary'),
  ];

  // Mini swatch hexes for legend
  hexes.push(
    { cx: 150, cy: 36, r: 6.5, kind: 'ring0', label: '0' },
    { cx: 150, cy: 52, r: 6.5, kind: 'ring1', label: '1' },
    { cx: 150, cy: 68, r: 6.5, kind: 'ring2', label: '2' },
  );

  return {
    id: '05',
    title: '19-Tile Grand Hexagon (Rings 0–2)',
    caption:
      'Build inside the 19-tile hexagon (1 center + 6 inner + 12 outer). Final score equals +1 pt per matching interior seam minus 1 pt per composted card.',
    ariaLabel:
      'Diagram for Game 05 Garden Architect showing the 19-tile Grand Hexagon composed of 1 center tile, 6 inner ring tiles, and 12 outer ring tiles',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes,
    seams,
    tokens: [],
    arrows: [],
    texts: [
      { x: 143, y: 20, text: '19-Tile Grand Hexagon', size: 7.4, color: '#173B2B', bold: true, align: 'start' },
      { x: 162, y: 38, text: 'Center starter (1 tile)', size: 6.4, color: '#1C1917', align: 'start' },
      { x: 162, y: 54, text: 'Inner ring (6 tiles)', size: 6.4, color: '#1C1917', align: 'start' },
      { x: 162, y: 70, text: 'Outer ring (12 tiles)', size: 6.4, color: '#1C1917', align: 'start' },
      { x: 143, y: 88, text: '+1 pt / matching seam', size: 6.6, color: '#173B2B', bold: true, align: 'start' },
      { x: 143, y: 99, text: '-1 pt / composted card', size: 6.4, color: '#B44B2F', bold: true, align: 'start' },
    ],
  };
}

function buildGame06Diagram(): GameDiagramSpec {
  const ox = 130;
  const oy = 56;
  const r = 13;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: kind !== 'empty' };
  };

  const centerPt = axialToXY(ox, oy, r, 0, 0);
  const gap1 = axialToXY(ox, oy, r, 1, 0);
  const gap2 = axialToXY(ox, oy, r, 2, 0);

  return {
    id: '06',
    title: 'Anchors, 2-Space Gap & Golden Center',
    caption:
      'Place each player’s Anchor with 2 empty hex spaces between it and the Golden Center. First unbroken matching path wins Bloom +8; block rivals along the way.',
    ariaLabel:
      'Diagram for Game 06 Hive Sabotage showing two player Anchors each separated by 2 empty hex spaces from the Golden Center, with Player 1 connecting a winning path and a blocker beside Player 2',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes: [
      // Player 1 Anchor -> connected path to Golden Center
      h(-3, 0, 'active', 'P1', 'ANCHOR'),
      h(-2, 0, 'card'),
      h(-1, 0, 'card'),
      // Golden Center
      h(0, 0, 'card'),
      // 2 Empty Spaces to Player 2 Anchor
      h(1, 0, 'empty', '1'),
      h(2, 0, 'empty', '2'),
      h(3, 0, 'terracottaCard', 'P2', 'ANCHOR'),
      // Sabotage blocking tile beside P2's route
      h(1, -1, 'active', 'BLK'),
    ],
    seams: [
      buildSeamOnEdge(ox, oy, r, -3, 0, 2, 'primary', true),
      buildSeamOnEdge(ox, oy, r, -2, 0, 2, 'primary', true),
      buildSeamOnEdge(ox, oy, r, -1, 0, 2, 'primary', true),
      buildSeamOnEdge(ox, oy, r, 0, 0, 1, 'secondary'),
    ],
    tokens: [
      { cx: centerPt.x, cy: centerPt.y, r: 8.5, fill: '#C4841D', stroke: '#F8E3B4', textColor: '#FFFDF7', label: 'GOLD' },
    ],
    arrows: [
      { x1: 98, y1: 86, x2: gap1.x - 6, y2: gap1.y + 8, color: '#78716C', dashed: true },
      { x1: 112, y1: 92, x2: gap2.x - 10, y2: gap2.y + 6, color: '#78716C', dashed: true },
    ],
    texts: [
      { x: 162, y: 18, text: 'First path to Center:', size: 6.4, color: '#57534E', align: 'start' },
      { x: 162, y: 28, text: 'Wins BLOOM +8 Trophy', size: 6.9, color: '#173B2B', bold: true, align: 'start' },
      { x: 170, y: 46, text: 'Block rival routes', size: 6.1, color: '#173B2B', align: 'start' },
      { x: 14, y: 76, text: 'Setup Distance:', size: 6.6, color: '#1C1917', bold: true, align: 'start' },
      { x: 14, y: 86, text: '2 empty hex spaces', size: 6.3, color: '#57534E', align: 'start' },
      { x: 14, y: 96, text: 'between Anchor & Center', size: 6.3, color: '#57534E', align: 'start' },
    ],
  };
}

function buildGame07Diagram(): GameDiagramSpec {
  const ox = 72;
  const oy = 56;
  const r = 13.8;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: kind === 'card' || kind === 'active' };
  };

  const decay2 = axialToXY(ox, oy, r, 1, 0);
  const spreadTarget = axialToXY(ox, oy, r, 2, 0);

  return {
    id: '07',
    title: 'Sealing Face-Down Autumn Decay',
    caption:
      'Surround every face-down autumn tile with living blooms. Each round, unsealed decay spreads to the adjacent empty space with the fewest living neighbors.',
    ariaLabel:
      'Diagram for Game 07 Autumn Containment showing two face-down autumn decay tiles partially surrounded by living blooms, with decay spreading to the empty space with 0 living neighbors',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes: [
      // 2 Face-down Autumn Seeds
      h(0, 0, 'decay', 'SEALED'),
      h(1, 0, 'decay', 'DECAY'),
      // Living bloom wall sealing left seed
      h(0, -1, 'card'),
      h(-1, 0, 'card'),
      h(-1, 1, 'card'),
      h(0, 1, 'card'),
      h(1, -1, 'card'),
      // Open adjacent spaces touching unsealed decay (1,0)
      h(2, -1, 'empty', '1 nbr'),
      h(2, 0, 'emptyAlert', '0 nbr'),
      h(1, 1, 'empty', '1 nbr'),
    ],
    seams: [
      buildSeamOnEdge(ox, oy, r, -1, 0, 1, 'primary'),
      buildSeamOnEdge(ox, oy, r, -1, 0, 3, 'primary'),
      buildSeamOnEdge(ox, oy, r, -1, 1, 2, 'primary'),
      buildSeamOnEdge(ox, oy, r, 0, -1, 2, 'primary'),
    ],
    tokens: [],
    arrows: [
      { x1: decay2.x + 7, y1: decay2.y + 4, x2: spreadTarget.x - 8, y2: spreadTarget.y - 4, color: '#B44B2F' },
    ],
    texts: [
      { x: 148, y: 20, text: 'Seal All Autumn Decay', size: 7.2, color: '#173B2B', bold: true, align: 'start' },
      { x: 148, y: 33, text: 'Living cards match flower edges', size: 6.1, color: '#44403C', align: 'start' },
      { x: 148, y: 43, text: '(decay borders need no match)', size: 5.9, color: '#78716C', align: 'start' },
      { x: 148, y: 60, text: 'Round-End Spread:', size: 6.5, color: '#B44B2F', bold: true, align: 'start' },
      { x: 148, y: 71, text: 'Flip decay onto open spot with', size: 6.1, color: '#44403C', align: 'start' },
      { x: 148, y: 81, text: 'fewest living neighbors (0 nbr)', size: 6.1, color: '#B44B2F', bold: true, align: 'start' },
      { x: 148, y: 98, text: 'Win: 0 gaps · Lose: 10 decay', size: 6.2, color: '#173B2B', bold: true, align: 'start' },
    ],
  };
}

function buildGame08Diagram(): GameDiagramSpec {
  const ox = 48;
  const oy = 37;
  const r = 17.5;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: kind !== 'empty' };
  };

  // Midpoint of (0,0)'s Bottom-Right edge (Edge 2), facing the open 2-edge pocket (1,0)
  const signalSeam = buildSeamOnEdge(ox, oy, r, 0, 0, 2, 'dashed');

  return {
    id: '08',
    title: 'Silent Edge Signals & 3 Wilt Markers',
    caption:
      'Never name plants aloud. Place a colored token on an open edge to request a +4 or +9 pocket, and protect the team’s 3 Wilt Markers.',
    ariaLabel:
      'Diagram for Game 08 Silent Pollination showing a blue signal token placed on an open card edge beside a +4 pocket and three Wilt Markers on the right',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    dividers: [{ x1: 134, y1: 12, x2: 134, y2: 102 }],
    hexes: [
      h(0, 0, 'card'),
      h(0, 1, 'card'),
      h(1, 0, 'empty', '+4?'),
    ],
    seams: [
      buildSeamOnEdge(ox, oy, r, 0, 0, 3, 'secondary'),
      signalSeam,
      buildSeamOnEdge(ox, oy, r, 0, 1, 1, 'dashed'),
    ],
    tokens: [
      // Blue player signal token sitting directly on the open edge
      { cx: signalSeam.mx, cy: signalSeam.my, r: 7.6, fill: '#2B4C7E', stroke: '#AEC5E3', textColor: '#F4F7FC', label: '!' },
      // 3 Wilt Markers on the right (2 intact, 1 spent)
      { cx: 164, cy: 66, r: 9.5, fill: '#B44B2F', stroke: '#F0BFA8', textColor: '#FDF8F2', label: 'W' },
      { cx: 194, cy: 66, r: 9.5, fill: '#B44B2F', stroke: '#F0BFA8', textColor: '#FDF8F2', label: 'W' },
      { cx: 224, cy: 66, r: 9.5, fill: '#D6D3D1', stroke: '#A8A29E', textColor: '#78716C', label: '×', dimmed: true },
    ],
    arrows: [
      { x1: 104, y1: 23, x2: signalSeam.mx + 6, y2: signalSeam.my - 6, qx: 92, qy: 28, color: '#2B4C7E' },
    ],
    texts: [
      { x: 102, y: 17, text: 'Signal Token', size: 6.6, color: '#2B4C7E', bold: true, align: 'middle' },
      { x: 64, y: 102, text: '“Keep edge open for +4!”', size: 6.3, color: '#2B4C7E', bold: true, align: 'middle' },
      { x: 148, y: 22, text: 'Silence Rule', size: 7.2, color: '#173B2B', bold: true, align: 'start' },
      { x: 148, y: 33, text: 'No talking or naming plants', size: 6.1, color: '#44403C', align: 'start' },
      { x: 148, y: 49, text: '3 Wilt Markers (Team Lives)', size: 6.6, color: '#8B2E2B', bold: true, align: 'start' },
      { x: 148, y: 88, text: 'Deadlock play = lose 1 Wilt', size: 6, color: '#57534E', align: 'start' },
      { x: 148, y: 100, text: 'Target: 55+ team pts to win', size: 6.5, color: '#173B2B', bold: true, align: 'start' },
    ],
  };
}

function buildGame09Diagram(): GameDiagramSpec {
  const ox = 56;
  const oy = 46;
  const r = 19;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: true };
  };

  return {
    id: '09',
    title: 'Game 09 · Cross-Face Bloom & Foliage Bridge',
    caption:
      'Every touching edge matches by species and at least 1 edge bridges Bloom to Foliage (+1 bonus for 2+ Cross-Face Bridges and +1 for Latin genus).',
    ariaLabel:
      'Herbarium Match diagram showing white Bloom and parchment Foliage hexagons joined across matching flower-to-leaf cross-face seams.',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes: [
      h(0, 0, 'card', 'BLOOM', 'Front'),
      h(1, 0, 'foliage', 'LEAF', 'Back'),
      h(0, 1, 'foliage', 'LEAF', 'Back'),
      h(1, 1, 'active', 'BLOOM', '+5 pts'),
    ],
    seams: [
      buildSeamOnEdge(ox, oy, r, 0, 0, 2, 'secondary', true),
      buildSeamOnEdge(ox, oy, r, 0, 0, 3, 'secondary', true),
      buildSeamOnEdge(ox, oy, r, 1, 0, 4, 'dashed'),
      buildSeamOnEdge(ox, oy, r, 1, 1, 0, 'primary', true),
      buildSeamOnEdge(ox, oy, r, 1, 1, 5, 'primary', true),
    ],
    tokens: [
      { cx: 164, cy: 76, r: 9.5, fill: '#B57B26', stroke: '#F0D8A8', textColor: '#FDF8F2', label: '+5' },
      { cx: 214, cy: 76, r: 9.5, fill: '#173B2B', stroke: '#A7C4B5', textColor: '#F7F5F0', label: '+1' },
    ],
    arrows: [],
    texts: [
      { x: 146, y: 24, text: 'Cross-Face Bridge Rule', size: 7.3, color: '#173B2B', bold: true, align: 'start' },
      { x: 146, y: 37, text: 'At least 1 Bloom <-> Leaf seam', size: 6.0, color: '#44403C', align: 'start' },
      { x: 146, y: 49, text: 'All touching edges match species', size: 6.0, color: '#57534E', align: 'start' },
      { x: 164, y: 95, text: '2-bridge', size: 5.8, color: '#8A5A12', bold: true, align: 'middle' },
      { x: 214, y: 95, text: 'Latin +1', size: 5.8, color: '#173B2B', bold: true, align: 'middle' },
    ],
  };
}

function buildGame10Diagram(): GameDiagramSpec {
  const r = 13.5;
  const leftOx = 64;
  const leftOy = 58;
  const rightOx = 196;
  const rightOy = 58;

  const lh = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(leftOx, leftOy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: true };
  };
  const rh = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(rightOx, rightOy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: true };
  };

  return {
    id: '10',
    title: 'Game 10 · 180° Sunbeam Axis & Clean Canopy Flip',
    caption:
      'When a Foliage tile sits between 2 directly opposite neighbors (180° apart) with no side neighbors, flip it across that axis into Bloom for +4 pts with zero broken seams.',
    ariaLabel:
      'Canopy and Understory diagram showing a foliage tile between directly opposite top and bottom neighbors on the left, then flipped left-to-right into a blooming white tile scoring +4 points with zero broken seams on the right.',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    dividers: [{ x1: 128, y1: 14, x2: 128, y2: 100 }],
    hexes: [
      lh(0, -1, 'foliage', 'LEAF'),
      lh(0, 0, 'foliage', 'LEAF', '180°'),
      lh(0, 1, 'foliage', 'LEAF'),
      rh(0, -1, 'foliage', 'LEAF'),
      rh(0, 0, 'active', 'BLOOM', '+4 pts'),
      rh(0, 1, 'foliage', 'LEAF'),
    ],
    seams: [
      buildSeamOnEdge(leftOx, leftOy, r, 0, 0, 0, 'secondary', true),
      buildSeamOnEdge(leftOx, leftOy, r, 0, 0, 3, 'secondary', true),
      buildSeamOnEdge(rightOx, rightOy, r, 0, 0, 0, 'primary', true),
      buildSeamOnEdge(rightOx, rightOy, r, 0, 0, 3, 'primary', true),
    ],
    tokens: [],
    arrows: [
      { x1: 100, y1: 58, x2: 156, y2: 58, qx: 128, qy: 44, color: '#173B2B' },
    ],
    texts: [
      { x: 64, y: 15, text: '1. 180° Sunbeam Pair', size: 6.8, color: '#5E5343', bold: true, align: 'middle' },
      { x: 128, y: 38, text: 'AXIS FLIP', size: 6.2, color: '#173B2B', bold: true, align: 'middle' },
      { x: 196, y: 15, text: '2. Clean Bloom (+4 pts)', size: 6.8, color: '#173B2B', bold: true, align: 'middle' },
      { x: 64, y: 104, text: 'Top & Bottom only', size: 5.8, color: '#57534E', align: 'middle' },
      { x: 196, y: 104, text: 'Both seams stay matched', size: 5.8, color: '#173B2B', bold: true, align: 'middle' },
    ],
  };
}

function buildGame11Diagram(): GameDiagramSpec {
  const ox = 86;
  const oy = 58;
  const r = 20;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: true };
  };

  return {
    id: '11',
    title: 'Game 11 · Foliage-Only Speed Match & Bloom Check',
    caption:
      'Race strictly on parchment Foliage backs—shout the species name first, snap matching leaves together, or flip to Bloom front to resolve a challenge.',
    ariaLabel:
      'Field Botanist Sprint diagram showing two parchment Foliage hexagons snapping together in real time with a callout to shout the species name first and flip to verify.',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes: [
      h(0, 0, 'foliage', 'TABLE', 'Leaves'),
      h(1, 0, 'active', 'YOURS', 'Leaves'),
      { cx: 228, cy: 62, r: 17, kind: 'card', label: 'BLOOM', sublabel: 'Verify', showWedges: true },
    ],
    seams: [buildSeamOnEdge(ox, oy, r, 0, 0, 2, 'primary', true)],
    tokens: [],
    arrows: [
      { x1: 150, y1: 30, x2: 132, y2: 50, qx: 146, qy: 44, color: '#173B2B' },
      { x1: 156, y1: 72, x2: 204, y2: 66, qx: 180, qy: 80, color: '#B44B2F', dashed: true },
    ],
    texts: [
      { x: 112, y: 20, text: '1. Shout “Clover!” (or “Trifolium!”)', size: 6.7, color: '#173B2B', bold: true, align: 'middle' },
      { x: 180, y: 92, text: 'Challenge? Flip!', size: 6.0, color: '#B44B2F', bold: true, align: 'middle' },
      { x: 228, y: 24, text: 'Instant Check', size: 6.8, color: '#44403C', bold: true, align: 'middle' },
      { x: 228, y: 35, text: 'Front confirms ID', size: 5.8, color: '#57534E', align: 'middle' },
      { x: 60, y: 98, text: 'Foliage-only stashes', size: 5.9, color: '#57534E', align: 'middle' },
    ],
  };
}

function buildGame12Diagram(): GameDiagramSpec {
  const ox = 72;
  const oy = 56;
  const r = 16.5;
  const h = (q: number, row: number, kind: DiagramHexKind, label?: string, sublabel?: string): DiagramHex => {
    const p = axialToXY(ox, oy, r, q, row);
    return { cx: p.x, cy: p.y, r, kind, label, sublabel, showWedges: true };
  };

  return {
    id: '12',
    title: 'Game 12 · Spring Foliage Grid & Summer Cascade Bloom',
    caption:
      'Plant 15 Foliage tiles in Spring, then spend a species card in Summer to flip a connected cluster of tiles sharing that plant into full Bloom at once.',
    ariaLabel:
      'Seasonal Harvest diagram showing a central blooming tile triggering chain-reaction bloom flips across adjacent foliage tiles sharing the same species.',
    width: DIAGRAM_WIDTH,
    height: DIAGRAM_HEIGHT,
    hexes: [
      h(0, 0, 'active', 'BLOOM', 'Trigger'),
      h(1, -1, 'card', 'BLOOM', 'Chain'),
      h(1, 0, 'card', 'BLOOM', 'Chain'),
      h(-1, 0, 'foliage', 'LEAF'),
      h(0, 1, 'foliage', 'LEAF'),
      h(0, -1, 'foliage', 'LEAF'),
    ],
    seams: [
      buildSeamOnEdge(ox, oy, r, 0, 0, 1, 'primary', true),
      buildSeamOnEdge(ox, oy, r, 0, 0, 2, 'primary', true),
      buildSeamOnEdge(ox, oy, r, 0, 0, 0, 'secondary'),
      buildSeamOnEdge(ox, oy, r, 0, 0, 3, 'secondary'),
      buildSeamOnEdge(ox, oy, r, 0, 0, 5, 'secondary'),
    ],
    tokens: [],
    arrows: [
      { x1: 136, y1: 38, x2: 112, y2: 43, color: '#173B2B' },
      { x1: 136, y1: 68, x2: 112, y2: 68, color: '#173B2B' },
    ],
    texts: [
      { x: 146, y: 24, text: 'Summer Cascade Flip', size: 7.3, color: '#173B2B', bold: true, align: 'start' },
      { x: 146, y: 38, text: 'Discard 1 species card', size: 6.1, color: '#44403C', align: 'start' },
      { x: 146, y: 51, text: 'Adjacent tiles sharing that', size: 6.0, color: '#57534E', align: 'start' },
      { x: 146, y: 61, text: 'plant also flip to Bloom!', size: 6.0, color: '#173B2B', bold: true, align: 'start' },
      { x: 146, y: 80, text: '3+ cascade = recycle 1 card', size: 5.9, color: '#8A5A12', bold: true, align: 'start' },
      { x: 146, y: 95, text: 'Goal: 12-15 blooming tiles', size: 6.3, color: '#173B2B', bold: true, align: 'start' },
    ],
  };
}

export const GAME_DIAGRAMS: Record<GameDiagramId, GameDiagramSpec> = {
  '01': buildGame01Diagram(),
  '02': buildGame02Diagram(),
  '03': buildGame03Diagram(),
  '04': buildGame04Diagram(),
  '05': buildGame05Diagram(),
  '06': buildGame06Diagram(),
  '07': buildGame07Diagram(),
  '08': buildGame08Diagram(),
  '09': buildGame09Diagram(),
  '10': buildGame10Diagram(),
  '11': buildGame11Diagram(),
  '12': buildGame12Diagram(),
};

export const ALL_GAME_DIAGRAM_IDS: GameDiagramId[] = [
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
];

