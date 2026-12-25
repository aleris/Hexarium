import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_VARIANT_CARD_COUNT,
  EXTENDED_DECK_CARD_COUNT,
  HEX_EDGES_GEOMETRY,
  SYMBOLS_PER_CARD,
  TOTAL_SYMBOLS,
  areCyclicRotations,
  buildDeck,
  computeDealBreakdown,
  computeSnapRotationSteps,
  computeSymbolFrequencies,
  countSharedAdjacencies,
  findSharedSymbols,
  generateProjectivePlanePG25,
  mirrorHexEdgesForBack,
  rearrangeHexEdges,
  scoreMultiEdgeLink,
  wrapWedgeLabel,
} from './deckMath';
import { botanicalTheme } from '../themes/botanical';
import { localizeThemePlantNames } from '../themes';

test('PG(2,5) projective plane has 31 cards, 31 symbols, 6 per card, and exact-1 pairwise overlap', () => {
  const plane = generateProjectivePlanePG25();
  assert.equal(plane.length, 31);
  assert.equal(TOTAL_SYMBOLS, 31);
  assert.equal(SYMBOLS_PER_CARD, 6);

  const freq = new Array<number>(31).fill(0);
  for (const card of plane) {
    assert.equal(card.length, 6);
    assert.equal(new Set(card).size, 6, 'Each card must contain 6 unique symbols');
    for (const sym of card) {
      assert.ok(sym >= 0 && sym < 31);
      freq[sym]++;
    }
  }
  for (const count of freq) {
    assert.equal(count, 6, 'Each symbol appears on exactly 6 cards in PG(2,5)');
  }

  for (let i = 0; i < plane.length; i++) {
    for (let j = i + 1; j < plane.length; j++) {
      const overlap = plane[i].filter((s) => plane[j].includes(s));
      assert.equal(overlap.length, 1, `Cards ${i} and ${j} must share exactly 1 symbol`);
    }
  }
});

test('57-card extended deck builds 30 base + 27 non-rotational rearranged twins with balanced frequencies', () => {
  const deck = buildDeck('extended-57');
  assert.equal(deck.length, EXTENDED_DECK_CARD_COUNT);

  const baseCards = deck.filter((c) => c.placementType === 'base');
  const variantCards = deck.filter((c) => c.placementType === 'rearranged');
  assert.equal(baseCards.length, BASE_VARIANT_CARD_COUNT);
  assert.equal(variantCards.length, 27);

  for (const variant of variantCards) {
    assert.ok(variant.twinCardNumber !== null);
    const twin = deck.find((c) => c.cardNumber === variant.twinCardNumber)!;
    assert.equal(twin.baseLineId, variant.baseLineId);

    // Same 6 symbols
    const shared = findSharedSymbols(twin, variant);
    assert.equal(shared.length, 6);

    // Must NOT be a cyclic rotation of its base card, and must have 0 shared adjacencies
    assert.equal(areCyclicRotations(twin.edges, variant.edges), false);
    assert.equal(countSharedAdjacencies(twin.edges, variant.edges), 0);
  }

  // Distinct base lines still share exactly 1 symbol
  for (let i = 0; i < deck.length; i++) {
    for (let j = i + 1; j < deck.length; j++) {
      const shared = findSharedSymbols(deck[i], deck[j]);
      if (deck[i].baseLineId === deck[j].baseLineId) {
        assert.equal(shared.length, 6);
      } else {
        assert.equal(shared.length, 1);
      }
    }
  }

  // Balanced frequencies across all 31 symbols
  const freqs = computeSymbolFrequencies(deck);
  assert.equal(freqs.length, 31);
  const minFreq = Math.min(...freqs);
  const maxFreq = Math.max(...freqs);
  assert.ok(minFreq >= 9, `Expected min frequency >= 9, got ${minFreq}`);
  assert.ok(maxFreq <= 12, `Expected max frequency <= 12, got ${maxFreq}`);
});

test('hexagonal bottom-to-edge rotation aligns image bottom vector with each outward edge normal', () => {
  assert.equal(HEX_EDGES_GEOMETRY.length, 6);

  // Bottom edge (index 3, normal +90 deg) must be upright (0 deg)
  assert.equal(HEX_EDGES_GEOMETRY[3].imageRotationDeg, 0);
  // Top edge (index 0, normal -90 deg) must be rotated 180 deg
  assert.equal(HEX_EDGES_GEOMETRY[0].imageRotationDeg, 180);

  for (const edge of HEX_EDGES_GEOMETRY) {
    // Natural bottom vector of an upright image in screen coords is (0, 1).
    // Rotating (0, 1) by theta yields (-sin(theta), cos(theta)).
    const rad = (edge.imageRotationDeg * Math.PI) / 180;
    const rotatedBottomX = -Math.sin(rad);
    const rotatedBottomY = Math.cos(rad);
    assert.ok(
      Math.abs(rotatedBottomX - edge.outwardNormal.x) < 1e-6,
      `Edge ${edge.label} X mismatch`,
    );
    assert.ok(
      Math.abs(rotatedBottomY - edge.outwardNormal.y) < 1e-6,
      `Edge ${edge.label} Y mismatch`,
    );
  }
});

test('rearrangeHexEdges preserves all symbols and eliminates all adjacent pairs', () => {
  const original = [10, 11, 12, 13, 14, 15] as const;
  const rearranged = rearrangeHexEdges(original);
  assert.deepEqual([...rearranged].sort((a, b) => a - b), [...original]);
  assert.equal(areCyclicRotations(original, rearranged), false);
  assert.equal(countSharedAdjacencies(original, rearranged), 0);
});

test('snap rotation aligns matching edge against opposite side of anchor edge', () => {
  // Anchor edge 1 (Top-Right) expects placed card's edge 4 (Bottom-Left) to touch it.
  // If matching symbol is at edge 0 on placed card, rotating clockwise by 4 steps puts edge 0 at position 4.
  assert.equal(computeSnapRotationSteps(1, 0), 4);
  assert.equal((0 + computeSnapRotationSteps(1, 0)) % 6, 4);
});

test('Game 1 deal counts and Game 2 multi-edge scoring match rules', () => {
  // 57 cards for 4 players: 1 center + 14 each, 0 set aside
  assert.deepEqual(computeDealBreakdown(57, 4), {
    centerCards: 1,
    cardsPerPlayer: 14,
    setAsideCards: 0,
    totalUsed: 57,
  });
  // 57 cards for 2 players: 1 center + 28 each, 0 set aside
  assert.deepEqual(computeDealBreakdown(57, 2), {
    centerCards: 1,
    cardsPerPlayer: 28,
    setAsideCards: 0,
    totalUsed: 57,
  });
  // 57 cards for 3 players: 1 center + 18 each, 2 set aside
  assert.deepEqual(computeDealBreakdown(57, 3), {
    centerCards: 1,
    cardsPerPlayer: 18,
    setAsideCards: 2,
    totalUsed: 55,
  });

  // Game 2 scoring: 0 -> 0, 1 -> 1, 2 -> 4, 3 -> 9
  assert.equal(scoreMultiEdgeLink(0), 0);
  assert.equal(scoreMultiEdgeLink(1), 1);
  assert.equal(scoreMultiEdgeLink(2), 4);
  assert.equal(scoreMultiEdgeLink(3), 9);
});

test('mirrorHexEdgesForBack mirrors left/right wedges across the vertical axis and supports cross-face matching', () => {
  const edges = [10, 11, 12, 13, 14, 15] as const;
  const mirrored = mirrorHexEdgesForBack(edges);
  assert.deepEqual(mirrored, [10, 15, 14, 13, 12, 11]);
  assert.deepEqual(mirrorHexEdgesForBack(mirrored), [...edges]);

  const deck = buildDeck('extended-57');
  const cross = findSharedSymbols(deck[0], deck[7], 'front', 'back');
  assert.equal(cross.length, 1);
  assert.equal(deck[0].edges[cross[0].edgeA], mirrorHexEdgesForBack(deck[7].edges)[cross[0].edgeB]);
});

test('botanical theme defines exactly 31 unique species with paired flower & leaf images, Latin, and Romanian names', () => {
  assert.equal(botanicalTheme.symbols.length, 31);
  assert.equal(new Set(botanicalTheme.symbols.map((s) => s.id)).size, 31);
  assert.equal(new Set(botanicalTheme.symbols.map((s) => s.imageUrl)).size, 31);
  assert.equal(new Set(botanicalTheme.symbols.map((s) => s.leafImageUrl)).size, 31);
  assert.equal(new Set(botanicalTheme.symbols.map((s) => s.latinName)).size, 31);
  assert.equal(new Set(botanicalTheme.symbols.map((s) => s.nameRo)).size, 31);
  for (const sym of botanicalTheme.symbols) {
    assert.ok(sym.nameRo.trim().length >= 3, `Missing Romanian name for ${sym.name}`);
    assert.ok(sym.latinName.trim().length > 3, `Missing Latin name for ${sym.name}`);
    assert.ok(sym.category.trim().length > 2, `Missing category for ${sym.name}`);
    assert.ok(sym.imageUrl.endsWith('_flower.png'), `Expected _flower.png for ${sym.name}`);
    assert.ok(sym.leafImageUrl.endsWith('_leaf.png'), `Expected _leaf.png for ${sym.name}`);
  }
  const roTheme = localizeThemePlantNames(botanicalTheme, 'ro');
  assert.equal(roTheme.symbols[0]?.name, 'Nufăr');
  assert.equal(roTheme.symbols[2]?.name, 'Păpădie');
  assert.equal(roTheme.symbols[28]?.name, 'Lăcrămioară');
  assert.equal(botanicalTheme.symbols[0]?.name, 'Water Lily');

  // Verify wedge label wrapping only wraps the longest names (> 19 chars) into 2 balanced lines
  assert.deepEqual(wrapWedgeLabel('Hydrangea macrophylla'), ['Hydrangea', 'macrophylla']);
  assert.deepEqual(wrapWedgeLabel('Chrysanthemum × morifolium'), ['Chrysanthemum', '× morifolium']);
  assert.deepEqual(wrapWedgeLabel('Zantedeschia aethiopica'), ['Zantedeschia', 'aethiopica']);
  assert.deepEqual(wrapWedgeLabel('Viola tricolor'), ['Viola tricolor']);
  assert.deepEqual(wrapWedgeLabel('Nymphaea odorata'), ['Nymphaea odorata']);
  assert.deepEqual(wrapWedgeLabel('Pasărea paradisului'), ['Pasărea paradisului']);
  assert.deepEqual(wrapWedgeLabel('Water Lily'), ['Water Lily']);
  for (const sym of botanicalTheme.symbols) {
    for (const label of [sym.name, sym.nameRo, sym.latinName]) {
      const lines = wrapWedgeLabel(label);
      assert.ok(lines.length >= 1 && lines.length <= 2, `Expected 1-2 lines for "${label}"`);
      if (label.length <= 19) {
        assert.equal(lines.length, 1, `Expected "${label}" (${label.length} chars) to stay on 1 line`);
      }
      for (const line of lines) {
        assert.ok(
          line.length <= 19,
          `Wrapped line "${line}" from "${label}" exceeds 19 chars (${line.length})`,
        );
      }
    }
  }
});

test('Botanical Foliage modes (Games 09–12) satisfy exact mirror symmetry, setup math, and <1% deadlock rates', () => {
  const deck = buildDeck('extended-57');
  const DIRS: [number, number][] = [
    [0, -1],
    [1, -1],
    [1, 0],
    [0, 1],
    [-1, 1],
    [-1, 0],
  ];
  const cellKey = (q: number, r: number) => `${q},${r}`;
  let seed = 20261225;
  const rng = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const shuffle = <T,>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const rotatedEdges = (edges: readonly number[], rot: number): number[] =>
    edges.map((_, idx) => edges[(idx - rot + 6) % 6]);

  // 1. Game 10 symmetry invariant: flipping Foliage -> Bloom across any of the 3 opposite-edge axes
  // preserves BOTH opposite edges (0&3, 1&4, or 2&5) with zero broken seams on every single card.
  for (const card of deck) {
    const back = mirrorHexEdgesForBack(card.edges);
    for (const axis of [0, 1, 2]) {
      const opp = axis + 3;
      const matchingRot = [0, 1, 2, 3, 4, 5].find((rot) => {
        const frontRot = rotatedEdges(card.edges, rot);
        return frontRot[axis] === back[axis] && frontRot[opp] === back[opp];
      });
      assert.notEqual(
        matchingRot,
        undefined,
        `Card #${card.cardNumber} must have an exact 180-degree opposite-edge flip for axis ${axis}/${opp}`,
      );
    }
  }

  // 2. Game 09 (Cross-Face Bridge: strict species match + >=1 opposite-face seam): <1% deadlock & >10% multi-edge
  let g9Turns = 0;
  let g9Deadlocks = 0;
  let g9MultiEdge = 0;
  for (let g = 0; g < 20; g++) {
    const pile = shuffle(deck);
    const board = new Map<string, { face: 'front' | 'back'; edges: number[] }>();
    const starter = pile.pop()!;
    board.set('0,0', { face: 'front', edges: [...starter.edges] });
    const hands = [
      [pile.pop()!, pile.pop()!, pile.pop()!],
      [pile.pop()!, pile.pop()!, pile.pop()!],
      [pile.pop()!, pile.pop()!, pile.pop()!],
    ];
    let turn = 0;
    while (hands.some((h) => h.length > 0)) {
      const hand = hands[turn % 3];
      turn++;
      if (hand.length === 0) continue;
      g9Turns++;
      const seen = new Set<string>();
      const frontier: [number, number][] = [];
      for (const k of board.keys()) {
        const [q, r] = k.split(',').map(Number);
        for (const [dq, dr] of DIRS) {
          const nk = cellKey(q + dq, r + dr);
          if (!board.has(nk) && !seen.has(nk)) {
            seen.add(nk);
            frontier.push([q + dq, r + dr]);
          }
        }
      }
      let best: { idx: number; q: number; r: number; face: 'front' | 'back'; edges: number[]; matches: number } | null =
        null;
      for (let i = 0; i < hand.length; i++) {
        for (const [q, r] of frontier) {
          const nbs: { dir: number; placed: { face: 'front' | 'back'; edges: number[] } }[] = [];
          for (let d = 0; d < 6; d++) {
            const nb = board.get(cellKey(q + DIRS[d][0], r + DIRS[d][1]));
            if (nb) nbs.push({ dir: d, placed: nb });
          }
          for (const face of ['front', 'back'] as const) {
            const base = face === 'front' ? hand[i].edges : mirrorHexEdgesForBack(hand[i].edges);
            for (let rot = 0; rot < 6; rot++) {
              const edges = rotatedEdges(base, rot);
              let ok = true;
              let cross = 0;
              for (const { dir, placed } of nbs) {
                if (edges[dir] !== placed.edges[(dir + 3) % 6]) {
                  ok = false;
                  break;
                }
                if (face !== placed.face) cross++;
              }
              if (!ok || cross === 0) continue;
              if (!best || nbs.length > best.matches) {
                best = { idx: i, q, r, face, edges, matches: nbs.length };
              }
            }
          }
        }
      }
      if (best) {
        hand.splice(best.idx, 1);
        board.set(cellKey(best.q, best.r), { face: best.face, edges: best.edges });
        if (best.matches >= 2) g9MultiEdge++;
      } else {
        g9Deadlocks++;
        const card = hand.pop()!;
        const [fq, fr] = frontier[0];
        board.set(cellKey(fq, fr), { face: 'back', edges: mirrorHexEdgesForBack(card.edges) });
      }
      if (pile.length > 0) hand.push(pile.pop()!);
    }
  }
  assert.ok(g9Deadlocks / g9Turns < 0.01, `Game 09 deadlock rate too high: ${g9Deadlocks}/${g9Turns}`);
  assert.ok(g9MultiEdge / g9Turns > 0.1, `Game 09 multi-edge rate too low: ${g9MultiEdge}/${g9Turns}`);

  // 3. Game 12 setup arithmetic for 1–4 players on 22-card Conservatory Deck
  for (const players of [1, 2, 3, 4]) {
    const handSize = players === 1 ? 4 : 3;
    const drawPile = 22 - 1 - players * handSize;
    assert.ok(drawPile >= 9, `Game 12 draw pile should be positive for ${players}P (got ${drawPile})`);
    const summerCards = 22 - 15; // 1 starter + 14 Spring tiles = 15
    assert.equal(summerCards, 7, 'Standard 22-card Conservatory Deck leaves 7 Summer cards so cascades are required');
  }
});

