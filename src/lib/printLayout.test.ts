import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRINT_CONFIG,
  PAPER_SPECS,
  buildPrintingInstructions,
  buildSheetPlan,
  buildTokenSheetLayout,
  computeSheetSlotPositions,
} from './printLayout';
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
  RULEBOOK_PAGE_COUNT,
} from './rulesData';
import { ALL_GAME_DIAGRAM_IDS, DIAGRAM_HEIGHT, DIAGRAM_WIDTH, GAME_DIAGRAMS } from './gameDiagrams';

test('all spaced and honeycomb hex slots stay strictly within sheet margins', () => {
  for (const paper of Object.values(PAPER_SPECS)) {
    for (const mode of ['spaced', 'honeycomb'] as const) {
      for (const diameter of [56, 62, 72]) {
        const margin = 11;
        const slots = computeSheetSlotPositions(paper, diameter, mode, margin);
        assert.ok(slots.length >= 4, `Expected >=4 cards on ${paper.id} ${mode} ${diameter}mm`);
        const r = diameter / 2;
        const halfH = (Math.sqrt(3) * r) / 2;
        for (const s of slots) {
          assert.ok(s.cx - r >= margin - 0.1, `Left overflow on ${paper.id} ${mode}`);
          assert.ok(s.cx + r <= paper.widthMm - margin + 0.1, `Right overflow on ${paper.id} ${mode}`);
          assert.ok(s.cy - halfH >= margin - 0.1, `Top overflow on ${paper.id} ${mode}`);
          assert.ok(s.cy + halfH <= paper.heightMm - margin + 0.1, `Bottom overflow on ${paper.id} ${mode}`);
        }
      }
    }
  }
});

test('honeycomb layout packs at least as many cards per A4 page as spaced layout at 62mm', () => {
  const spaced = computeSheetSlotPositions(PAPER_SPECS.a4, 62, 'spaced');
  const honeycomb = computeSheetSlotPositions(PAPER_SPECS.a4, 62, 'honeycomb');
  assert.ok(honeycomb.length >= spaced.length);
});

test('buildSheetPlan builds manual compact plan with separate print guide, keepable cover, cards, back, tokens, and rules', () => {
  const plan = buildSheetPlan(57, DEFAULT_PRINT_CONFIG);
  assert.equal(plan.cardsPerPage, plan.slotsPerPage.length);
  assert.equal(plan.cardPages, Math.ceil(57 / plan.cardsPerPage));
  assert.equal(plan.guidePages, 1);
  assert.equal(plan.coverPages, 1);
  assert.equal(plan.backPages, 1);
  assert.equal(plan.tokenPages, 2);
  assert.equal(plan.rulesPages, RULEBOOK_PAGE_COUNT);
  assert.equal(plan.totalPages, 1 + 1 + plan.cardPages + 1 + 2 + RULEBOOK_PAGE_COUNT);
  assert.equal(plan.pages[0]?.kind, 'print-guide');
  assert.equal(plan.pages[1]?.kind, 'cover');
  assert.equal(plan.pages[2]?.kind, 'card-front');
  assert.equal(plan.pages[plan.cardPages + 2]?.kind, 'card-back');

  const guide = buildPrintingInstructions(plan, DEFAULT_PRINT_CONFIG, 57);
  assert.match(guide.heading, /Manual Double-Sided/i);
  const fullText = guide.steps.map((s) => `${s.lead} ${s.body}`).join(' ');
  assert.match(fullText, new RegExp(`exactly ${plan.cardPages} times`));
  assert.match(fullText, /Tokens Back/i);
  assert.ok(guide.cuttingAndTokensNotes.length >= 4);
  const notesText = guide.cuttingAndTokensNotes.map((n) => `${n.lead} ${n.body}`).join(' ');
  assert.match(notesText, /1-Sheet Test/i);
  assert.match(notesText, /rotate the stack 180/i);
});

test('buildSheetPlan auto-duplex mode separates guide and cover with bordered cover-back and aligns all fronts on odd pages', () => {
  const duplexConfig = { ...DEFAULT_PRINT_CONFIG, interleaveBacksForDuplex: true };
  const plan = buildSheetPlan(57, duplexConfig);

  assert.equal(plan.guidePages, 2); // Print Guide (p.1) + plain blank back (p.2)
  assert.equal(plan.coverPages, 2); // Cover (p.3) + bordered blank cover-back (p.4)
  assert.equal(plan.backPages, plan.cardPages);
  assert.equal(plan.tokenPages, 2);
  assert.equal(plan.totalPages % 2, 0, 'Auto-duplex PDF must have an even total page count');
  assert.equal(plan.pages[0]?.kind, 'print-guide');
  assert.deepEqual(plan.pages[1], { kind: 'duplex-blank', pageNumber: 2, variant: 'plain' });
  assert.equal(plan.pages[2]?.kind, 'cover');
  assert.deepEqual(plan.pages[3], { kind: 'duplex-blank', pageNumber: 4, variant: 'cover-back' });

  // Every card-front is odd and immediately followed by its matching card-back on even
  for (let i = 0; i < plan.pages.length; i++) {
    const p = plan.pages[i];
    if (p.kind === 'card-front') {
      assert.equal(p.pageNumber % 2, 1, `Card front sheet ${p.sheetIndex + 1} must be on an odd page`);
      const next = plan.pages[i + 1];
      assert.ok(next && next.kind === 'card-back', 'Card front must be followed directly by card-back');
      assert.equal(next.sheetIndex, p.sheetIndex);
      assert.equal(next.slotCount, p.cardCount);
    }
    if (p.kind === 'tokens-front') {
      assert.equal(p.pageNumber % 2, 1, 'Tokens front must be on an odd page');
      const next = plan.pages[i + 1];
      assert.ok(next && next.kind === 'tokens-back', 'Tokens front must be followed directly by tokens-back');
    }
    if (p.kind === 'rules' && p.rulePage === 1) {
      assert.equal(p.pageNumber % 2, 1, 'Rulebook page 1 must start on an odd page');
    }
  }

  const guide = buildPrintingInstructions(plan, duplexConfig, 57);
  assert.match(guide.heading, /Automatic Duplex/i);
  const fullText = guide.steps.map((s) => `${s.lead} ${s.body}`).join(' ');
  assert.match(fullText, /Flip on Long Edge/i);
  assert.ok(guide.cuttingAndTokensNotes.length >= 3);
});

test('rulesData includes all 6 additional modes (Games 03–08) with estimated times', () => {
  assert.equal(RULEBOOK_PAGE_COUNT, 4);
  assert.equal(ADDITIONAL_GAME_MODES.length, 6);
  assert.deepEqual(
    ADDITIONAL_GAME_MODES.map((m) => m.number),
    ['03', '04', '05', '06', '07', '08'],
  );
  const titles = ADDITIONAL_GAME_MODES.map((m) => m.title);
  assert.ok(titles.includes('Autumn Containment'));
  assert.ok(titles.includes('Silent Pollination'));
  for (const mode of ADDITIONAL_GAME_MODES) {
    assert.ok(mode.estimatedTime.includes('min'), `Mode ${mode.title} should include estimated play time`);
    assert.ok(mode.steps.length >= 4, `Mode ${mode.title} should have at least 4 steps`);
    assert.ok(mode.notes.length >= 2, `Mode ${mode.title} should have at least 2 notes`);
  }
});

test('buildTokenSheetLayout fits all 88 tokens inside margins without overlap on A4 and US Letter', () => {
  for (const paper of Object.values(PAPER_SPECS)) {
    const margin = 11;
    const layout = buildTokenSheetLayout(paper, margin);
    assert.equal(layout.tokens.length, 88);

    const playerTokens = layout.tokens.filter((t) => t.category === 'player');
    const scoreTokens = layout.tokens.filter((t) => t.category === 'score');
    const specialTokens = layout.tokens.filter((t) => t.category === 'special');
    assert.equal(playerTokens.length, 48);
    assert.equal(scoreTokens.length, 36);
    assert.equal(specialTokens.length, 4);

    // Every token must sit strictly inside printable margins
    for (const t of layout.tokens) {
      const halfH = (Math.sqrt(3) * t.radius) / 2;
      assert.ok(t.cx - t.radius >= margin - 0.1, `${paper.id} token ${t.id} left overflow`);
      assert.ok(
        t.cx + t.radius <= paper.widthMm - margin + 0.1,
        `${paper.id} token ${t.id} right overflow`,
      );
      assert.ok(t.cy - halfH >= margin - 0.1, `${paper.id} token ${t.id} top overflow`);
      assert.ok(
        t.cy + halfH <= paper.heightMm - margin + 0.1,
        `${paper.id} token ${t.id} bottom overflow (y=${(t.cy + halfH).toFixed(1)} vs ${paper.heightMm - margin})`,
      );
    }

    // No two tokens overlap
    for (let i = 0; i < layout.tokens.length; i++) {
      for (let j = i + 1; j < layout.tokens.length; j++) {
        const a = layout.tokens[i];
        const b = layout.tokens[j];
        const dist = Math.hypot(a.cx - b.cx, a.cy - b.cy);
        const minInradiusSum = ((a.radius + b.radius) * Math.sqrt(3)) / 2;
        assert.ok(
          dist > minInradiusSum + 1.0,
          `${paper.id} overlap between ${a.id} and ${b.id} (dist=${dist.toFixed(2)})`,
        );
      }
    }
  }
});

test('all 8 game geometry diagrams stay strictly within viewBox bounds with expected mechanics', () => {
  assert.equal(ALL_GAME_DIAGRAM_IDS.length, 8);
  for (const id of ALL_GAME_DIAGRAM_IDS) {
    const spec = GAME_DIAGRAMS[id];
    assert.ok(spec, `Missing diagram for Game ${id}`);
    assert.equal(spec.width, DIAGRAM_WIDTH);
    assert.equal(spec.height, DIAGRAM_HEIGHT);
    assert.ok(spec.hexes.length >= 3, `Game ${id} should render at least 3 hex tiles`);
    for (const h of spec.hexes) {
      const halfH = (Math.sqrt(3) * h.r) / 2;
      assert.ok(h.cx - h.r >= 0, `Game ${id} hex left overflow (${h.cx - h.r})`);
      assert.ok(h.cx + h.r <= spec.width, `Game ${id} hex right overflow (${h.cx + h.r})`);
      assert.ok(h.cy - halfH >= 0, `Game ${id} hex top overflow (${h.cy - halfH})`);
      assert.ok(h.cy + halfH <= spec.height, `Game ${id} hex bottom overflow (${h.cy + halfH})`);
    }
    for (const tok of spec.tokens) {
      assert.ok(tok.cx - tok.r >= 0 && tok.cx + tok.r <= spec.width, `Game ${id} token X bounds`);
      assert.ok(tok.cy - tok.r >= 0 && tok.cy + tok.r <= spec.height, `Game ${id} token Y bounds`);
    }
  }
  // Verify Game 05 renders all 19 Grand Hexagon tiles (+3 legend swatches)
  assert.equal(
    GAME_DIAGRAMS['05'].hexes.filter((h) => h.r > 8).length,
    19,
  );
  // Verify Game 03 encloses 1 empty center with 6 surrounding cards
  assert.equal(GAME_DIAGRAMS['03'].hexes.length, 7);
  assert.equal(GAME_DIAGRAMS['03'].hexes.filter((h) => h.kind === 'empty').length, 1);
  // Verify Game 06 has exactly 2 empty spacer hexes between Anchor and Golden Center
  assert.equal(GAME_DIAGRAMS['06'].hexes.filter((h) => h.kind === 'empty').length, 2);
});

const WIN_ANSI_EXTRA = new Set([
  0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6,
  0x2030, 0x0160, 0x2039, 0x0152, 0x017d, 0x2018, 0x2019, 0x201c,
  0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a,
  0x0153, 0x017e, 0x0178,
]);

function assertWinAnsiSafe(label: string, text: string) {
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    assert.ok(
      cp <= 0xff || WIN_ANSI_EXTRA.has(cp),
      `Non-WinAnsi character "${ch}" (U+${cp.toString(16).toUpperCase().padStart(4, '0')}) in ${label}: "${text}"`,
    );
  }
}

test('all rulebook, diagram, and printing instruction copy is strictly WinAnsi-safe for jsPDF', () => {
  const stepGroups = [
    ['GAME_1_STEPS', GAME_1_STEPS],
    ['GAME_1_VERIFICATION', GAME_1_VERIFICATION],
    ['GAME_2_INTRO_STEPS', GAME_2_INTRO_STEPS],
    ['GAME_2_CLOSING_STEPS', GAME_2_CLOSING_STEPS],
    ['GAME_2_VERIFICATION', GAME_2_VERIFICATION],
  ] as const;

  for (const [name, items] of stepGroups) {
    items.forEach((item, idx) => {
      assertWinAnsiSafe(`${name}[${idx}].lead`, item.lead);
      assertWinAnsiSafe(`${name}[${idx}].body`, item.body);
    });
  }

  for (const meta of [GAME_1_META, GAME_2_META]) {
    assertWinAnsiSafe(`meta ${meta.number}`, `${meta.title} ${meta.players} ${meta.estimatedTime} ${meta.pacing}`);
  }

  for (const entry of ALL_GAME_CATALOG) {
    assertWinAnsiSafe(`catalog ${entry.number}`, `${entry.title} ${entry.players} ${entry.estimatedTime} ${entry.pacing}`);
  }

  for (const mode of ADDITIONAL_GAME_MODES) {
    assertWinAnsiSafe(`mode ${mode.number}`, `${mode.title} ${mode.players} ${mode.estimatedTime} ${mode.pacing} ${mode.summary}`);
    mode.steps.forEach((s, i) => {
      assertWinAnsiSafe(`mode ${mode.number} step ${i}`, `${s.lead} ${s.body}`);
    });
    mode.notes.forEach((n, i) => {
      assertWinAnsiSafe(`mode ${mode.number} note ${i}`, `${n.lead} ${n.body}`);
    });
  }

  for (const id of ALL_GAME_DIAGRAM_IDS) {
    const spec = GAME_DIAGRAMS[id];
    spec.texts.forEach((t, i) => assertWinAnsiSafe(`diagram ${id} text ${i}`, t.text));
    spec.hexes.forEach((h, i) => {
      if (h.label) assertWinAnsiSafe(`diagram ${id} hex ${i} label`, h.label);
      if (h.sublabel) assertWinAnsiSafe(`diagram ${id} hex ${i} sublabel`, h.sublabel);
    });
  }

  for (const duplex of [false, true]) {
    const cfg = { ...DEFAULT_PRINT_CONFIG, interleaveBacksForDuplex: duplex };
    const plan = buildSheetPlan(57, cfg);
    const guide = buildPrintingInstructions(plan, cfg, 57);
    assertWinAnsiSafe(`guide duplex=${duplex} heading`, guide.heading);
    assertWinAnsiSafe(`guide duplex=${duplex} modeBadge`, guide.modeBadge);
    assertWinAnsiSafe(`guide duplex=${duplex} sheetSummary`, guide.sheetSummary);
    assertWinAnsiSafe(`guide duplex=${duplex} quickSettings`, guide.quickSettings);
    guide.steps.forEach((s, i) => assertWinAnsiSafe(`guide duplex=${duplex} step ${i}`, `${s.lead} ${s.body}`));
    guide.cuttingAndTokensNotes.forEach((n, i) =>
      assertWinAnsiSafe(`guide duplex=${duplex} note ${i}`, `${n.lead} ${n.body}`),
    );
  }
});

