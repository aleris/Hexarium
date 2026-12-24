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
  rearrangeHexEdges,
  scoreMultiEdgeLink,
} from './deckMath';
import { botanicalTheme } from '../themes/botanical';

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

test('botanical theme defines exactly 31 unique symbols', () => {
  assert.equal(botanicalTheme.symbols.length, 31);
  assert.equal(new Set(botanicalTheme.symbols.map((s) => s.id)).size, 31);
  assert.equal(new Set(botanicalTheme.symbols.map((s) => s.imageUrl)).size, 31);
});
