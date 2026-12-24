import { useMemo, useState } from 'react';
import { Shuffle, Printer } from 'lucide-react';
import {
  HEX_EDGES_GEOMETRY,
  computeSnapRotationSteps,
  countSharedAdjacencies,
  findSharedSymbols,
  type DeckVariantId,
  type HexCard,
} from '../lib/deckMath';
import type { CardTheme } from '../themes';
import { HexCardGroup, HexCardSvg } from './HexCardSvg';
import { CardDetailModal } from './CardDetailModal';

interface DeckStudioViewProps {
  deck: HexCard[];
  deckVariant: DeckVariantId;
  onChangeDeckVariant: (variant: DeckVariantId) => void;
  theme: CardTheme;
  symbolFilter: number | 'all';
  onChangeSymbolFilter: (symbolId: number | 'all') => void;
  onNavigateToPrint: () => void;
}

type DeckFilter = 'all' | 'base' | 'rearranged';

export function DeckStudioView({
  deck,
  deckVariant,
  onChangeDeckVariant,
  theme,
  symbolFilter,
  onChangeSymbolFilter,
  onNavigateToPrint,
}: DeckStudioViewProps) {
  const [filterType, setFilterType] = useState<DeckFilter>('all');
  const [pairAIndex, setPairAIndex] = useState<number>(0);
  const [pairBIndex, setPairBIndex] = useState<number>(7);
  const [inspectedCard, setInspectedCard] = useState<HexCard | null>(null);

  const safeCardA = deck[pairAIndex % deck.length] ?? deck[0];
  const safeCardB =
    deck[pairBIndex % deck.length] && deck[pairBIndex % deck.length].cardNumber !== safeCardA.cardNumber
      ? deck[pairBIndex % deck.length]
      : deck[(pairAIndex + 1) % deck.length];

  const sharedMatches = useMemo(
    () => findSharedSymbols(safeCardA, safeCardB),
    [safeCardA, safeCardB],
  );

  // Snap Card B physically onto the Top-Right edge (edge 1) or Right-facing link of Card A
  const primaryMatch = sharedMatches[0];
  // Rotate Card A so its matching edge sits on Edge 1 (Top-Right, outward -30°) or Edge 2 (Bottom-Right, +30°);
  // better yet, align matching edge of Card A to Edge 1 (Top-Right) and matching edge of Card B to Edge 4 (Bottom-Left)
  // OR align Card A to Edge 2 (Bottom-Right) / Edge 1 (Top-Right). Even cleaner: rotate Card A so match sits on Top-Right (edge 1)
  // and Card B sits snapped directly across the shared edge! Wait: horizontally side-by-side looks cleanest if
  // flat-top hexes link along Edge 1 (Top-Right, -30°) or Edge 2 (Bottom-Right, +30°), offset by (1.5*R, ±sqrt(3)/2*R).
  const anchorDisplayEdge = 2; // Bottom-Right (+30°), compact side-by-side silhouette
  const rotStepsA = primaryMatch ? (anchorDisplayEdge - primaryMatch.edgeA + 6) % 6 : 0;
  const rotStepsB = primaryMatch
    ? computeSnapRotationSteps(anchorDisplayEdge, primaryMatch.edgeB)
    : 0;

  const isTwinPair = safeCardA.baseLineId === safeCardB.baseLineId;
  const sharedAdjacencies = isTwinPair
    ? countSharedAdjacencies(safeCardA.edges, safeCardB.edges)
    : null;

  const filteredCards = useMemo(() => {
    return deck.filter((card) => {
      if (filterType === 'base' && card.placementType !== 'base') return false;
      if (filterType === 'rearranged' && card.placementType !== 'rearranged') return false;
      if (symbolFilter !== 'all' && !card.edges.includes(symbolFilter)) return false;
      return true;
    });
  }, [deck, filterType, symbolFilter]);

  const baseCount = useMemo(() => deck.filter((c) => c.placementType === 'base').length, [deck]);
  const variantCount = useMemo(
    () => deck.filter((c) => c.placementType === 'rearranged').length,
    [deck],
  );

  const handleRandomPair = () => {
    const nextA = Math.floor(Math.random() * deck.length);
    let nextB = Math.floor(Math.random() * deck.length);
    if (nextB === nextA) nextB = (nextA + 1) % deck.length;
    setPairAIndex(nextA);
    setPairBIndex(nextB);
  };

  const handleTestTwinPair = () => {
    const firstTwin = deck.find((c) => c.placementType === 'rearranged' && c.twinCardNumber !== null);
    if (!firstTwin || firstTwin.twinCardNumber === null) return;
    const idxA = deck.findIndex((c) => c.cardNumber === firstTwin.twinCardNumber);
    const idxB = deck.findIndex((c) => c.cardNumber === firstTwin.cardNumber);
    if (idxA !== -1 && idxB !== -1) {
      setPairAIndex(idxA);
      setPairBIndex(idxB);
    }
  };

  const inspectedTwin =
    inspectedCard && inspectedCard.twinCardNumber !== null
      ? deck.find((c) => c.cardNumber === inspectedCard.twinCardNumber) ?? null
      : null;

  return (
    <div className="space-y-12">
      {/* Hero + Interactive Hex Pair Verifier */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between py-2">
          <div>
            <p className="text-xs font-mono text-stone-500 tracking-wide">
              Theme: {theme.name} · 31 Symbols · 6 Per Card · PG(2, 5)
            </p>
            <h1 className="mt-3 text-4xl lg:text-[2.75rem] leading-[1.12] font-semibold tracking-tight text-stone-900">
              Hexagonal Botanical Matching Deck
            </h1>
            <p className="mt-4 text-base leading-relaxed text-stone-600 max-w-prose">
              Built on the 31-symbol projective plane with 6 hand-drawn plants per hexagon.
              Each symbol sits inside its 1/6 wedge with its base aligned along the outer edge,
              expanded to 57 cards using non-rotational edge rearrangements so 4 players deal evenly
              (14 cards each plus 1 table center).
            </p>
          </div>

          <div className="mt-8 space-y-5">
            <div className="grid grid-cols-3 gap-4 border-y border-stone-200 py-4">
              <div>
                <p className="text-xs text-stone-500">Printed Deck</p>
                <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-stone-900">
                  {deck.length}
                </p>
                <p className="text-xs text-stone-500">
                  {deckVariant === 'extended-57' ? '30 base + 27 twins' : 'Unique lines'}
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-500">4-Player Deal</p>
                <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-stone-900">
                  {Math.floor((deck.length - 1) / 4)} ea
                </p>
                <p className="text-xs text-stone-500">+ 1 center card</p>
              </div>
              <div>
                <p className="text-xs text-stone-500">Unique Flora</p>
                <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-stone-900">
                  31
                </p>
                <p className="text-xs text-stone-500">6² − 6 + 1 = 31</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onNavigateToPrint}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#173B2B] rounded-lg hover:bg-[#1E4D38] transition-colors whitespace-nowrap"
              >
                <Printer className="h-4 w-4" />
                Configure Print Sheets
              </button>

              <div
                className="inline-flex items-center p-1 bg-stone-200/70 rounded-lg"
                role="group"
                aria-label="Deck size preset"
              >
                {(
                  [
                    { id: 'extended-57', label: '57 Cards' },
                    { id: 'base-30', label: '30 Base' },
                    { id: 'full-plane-31', label: '31 Plane' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDeckVariant(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      deckVariant === opt.id
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Edge-Link Verifier Surface */}
        <div className="lg:col-span-7 rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-stone-900">
                Interactive Edge-Link Verifier
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Pick any two cards to verify their exact symbol match and bottom-to-edge hex alignment.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {deckVariant === 'extended-57' && (
                <button
                  type="button"
                  onClick={handleTestTwinPair}
                  className="px-3 py-1.5 text-xs font-medium text-stone-700 border border-stone-200 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap"
                >
                  Inspect Twin Order
                </button>
              )}
              <button
                type="button"
                onClick={handleRandomPair}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 border border-stone-200 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Random Pair
              </button>
            </div>
          </div>

          {/* Two linked flat-top hexagons snapped cleanly edge-to-edge */}
          <div className="my-4 flex items-center justify-center rounded-lg bg-[#F4F1EA] px-4 py-6">
            <svg
              viewBox="-115 -100 380 286"
              className="w-full max-w-[490px] h-auto"
              role="img"
              aria-label={`Card ${safeCardA.cardNumber} snapped edge-to-edge with Card ${safeCardB.cardNumber} sharing ${
                primaryMatch ? theme.symbols[primaryMatch.symbolId].name : 'symbol'
              }`}
            >
              {/* Card A centered at (0, 0) */}
              <g transform="translate(0, 0)">
                <HexCardGroup
                  card={safeCardA}
                  theme={theme}
                  rotationSteps={rotStepsA}
                  highlightedEdges={primaryMatch ? [primaryMatch.edgeA] : []}
                />
              </g>

              {/* Card B snapped along Bottom-Right edge (+30°): offset = (150, 86.6025) */}
              <g transform="translate(150, 86.60)">
                <HexCardGroup
                  card={safeCardB}
                  theme={theme}
                  rotationSteps={rotStepsB}
                  highlightedEdges={primaryMatch ? [primaryMatch.edgeB] : []}
                />
              </g>
            </svg>
          </div>

          {/* Pair Controls & Match Readout */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2 text-stone-600">
                <span>Card A</span>
                <select
                  aria-label="Select Card A for edge comparison"
                  value={safeCardA.cardNumber - 1}
                  onChange={(e) => setPairAIndex(Number(e.target.value))}
                  className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#173B2B]"
                >
                  {deck.map((c, idx) => (
                    <option key={c.cardNumber} value={idx}>
                      #{String(c.cardNumber).padStart(2, '0')} ({c.placementType === 'rearranged' ? 'Twin' : 'Base'})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2 text-stone-600">
                <span>Card B</span>
                <select
                  aria-label="Select Card B for edge comparison"
                  value={safeCardB.cardNumber - 1}
                  onChange={(e) => setPairBIndex(Number(e.target.value))}
                  className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#173B2B]"
                >
                  {deck.map((c, idx) => (
                    <option key={c.cardNumber} value={idx}>
                      #{String(c.cardNumber).padStart(2, '0')} ({c.placementType === 'rearranged' ? 'Twin' : 'Base'})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-stone-700">
              {primaryMatch && (
                <img
                  src={theme.symbols[primaryMatch.symbolId].imageUrl}
                  alt={theme.symbols[primaryMatch.symbolId].name}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 object-contain"
                />
              )}
              <span>
                {isTwinPair ? (
                  <>
                    <strong className="font-semibold text-stone-900">Same-Symbol Twins</strong> · 6 shared flowers ·{' '}
                    <span className="font-mono">{sharedAdjacencies}</span> shared neighbor pairs
                  </>
                ) : primaryMatch ? (
                  <>
                    Matches on{' '}
                    <strong className="font-semibold text-stone-900">
                      {theme.symbols[primaryMatch.symbolId].name}
                    </strong>{' '}
                    ({HEX_EDGES_GEOMETRY[primaryMatch.edgeA].label} ↔{' '}
                    {HEX_EDGES_GEOMETRY[primaryMatch.edgeB].label})
                  </>
                ) : (
                  'Select two distinct cards'
                )}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Full Deck Filterable Gallery */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <h2 className="text-2xl font-semibold text-stone-900">
              Complete Hexagonal Deck ({filteredCards.length} of {deck.length} Cards)
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Click any card to inspect its 6 edge orientations or compare it against its rearranged twin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {deckVariant === 'extended-57' && (
              <div
                className="inline-flex items-center p-1 bg-stone-200/70 rounded-lg"
                role="group"
                aria-label="Filter by placement type"
              >
                {(
                  [
                    { id: 'all', label: `All (${deck.length})` },
                    { id: 'base', label: `Base (${baseCount})` },
                    { id: 'rearranged', label: `Rearranged (${variantCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterType(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      filterType === tab.id
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-stone-600">
              <span className="whitespace-nowrap">Filter by plant</span>
              <select
                aria-label="Filter deck by botanical symbol"
                value={symbolFilter}
                onChange={(e) =>
                  onChangeSymbolFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#173B2B]"
              >
                <option value="all">All 31 symbols</option>
                {theme.symbols.map((sym) => (
                  <option key={sym.id} value={sym.id}>
                    {String(sym.id + 1).padStart(2, '0')} — {sym.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5"
          data-testid="deck-card-grid"
        >
          {filteredCards.map((card) => (
            <button
              key={card.cardNumber}
              type="button"
              onClick={() => setInspectedCard(card)}
              className="group text-left rounded-xl border border-stone-200/90 bg-white p-3.5 transition-transform duration-150 hover:-translate-y-0.5 hover:border-stone-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173B2B]"
            >
              <HexCardSvg
                card={card}
                theme={theme}
                highlightedEdges={
                  symbolFilter !== 'all' ? [card.edges.indexOf(symbolFilter)] : []
                }
                className="w-full h-auto"
              />
              <div className="mt-2.5 flex items-center justify-between text-xs text-stone-500">
                <span className="font-mono font-medium text-stone-800 tabular-nums">
                  #{String(card.cardNumber).padStart(2, '0')}
                </span>
                <span className="truncate">
                  {card.placementType === 'rearranged'
                    ? `Twin of #${String(card.twinCardNumber).padStart(2, '0')}`
                    : `Base ${card.baseLineId + 1}`}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {inspectedCard && (
        <CardDetailModal
          card={inspectedCard}
          twinCard={inspectedTwin}
          theme={theme}
          onClose={() => setInspectedCard(null)}
          onSelectCard={(next) => setInspectedCard(next)}
          onCompareInMatcher={(a, b) => {
            const idxA = deck.findIndex((c) => c.cardNumber === a.cardNumber);
            const idxB = deck.findIndex((c) => c.cardNumber === b.cardNumber);
            if (idxA !== -1 && idxB !== -1) {
              setPairAIndex(idxA);
              setPairBIndex(idxB);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        />
      )}
    </div>
  );
}
