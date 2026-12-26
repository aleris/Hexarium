import { useMemo, useState } from 'react';
import { computeSymbolFrequencies, type HexCard } from '../lib/deckMath';
import type { CardTheme } from '../themes';

interface BotanicalAtlasViewProps {
  deck: HexCard[];
  theme: CardTheme;
  onFilterSymbolInStudio: (symbolId: number) => void;
}

export function BotanicalAtlasView({
  deck,
  theme,
  onFilterSymbolInStudio,
}: BotanicalAtlasViewProps) {
  const [viewMode, setViewMode] = useState<'sliced' | 'plates'>('sliced');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const frequencies = useMemo(() => computeSymbolFrequencies(deck), [deck]);
  const minFreq = Math.min(...frequencies);
  const maxFreq = Math.max(...frequencies);

  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const sym of theme.symbols) {
      if (!seen.includes(sym.category)) seen.push(sym.category);
    }
    return seen;
  }, [theme.symbols]);

  const visibleSymbols = useMemo(() => {
    if (categoryFilter === 'all') return theme.symbols;
    return theme.symbols.filter((s) => s.category === categoryFilter);
  }, [theme.symbols, categoryFilter]);

  const masterPlates = theme.masterSheetUrls?.length
    ? theme.masterSheetUrls
    : [theme.masterSheetUrl];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-mono text-stone-500">
            {theme.folderPath} · 31 Species · 62 Cutout PNGs (Bloom + Foliage)
          </p>
          <h1 className="mt-1.5 text-3xl lg:text-4xl font-semibold text-stone-900">
            {theme.name} — Field Atlas
          </h1>
          <p className="mt-2 text-sm text-stone-600 max-w-2xl">
            Every species is selected so both its flower head and leaf silhouette remain unmistakably
            distinct. Each species appears between{' '}
            <span className="font-mono text-stone-900">{minFreq}</span> and{' '}
            <span className="font-mono text-stone-900">{maxFreq}</span> times across the{' '}
            {deck.length}-card deck.
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-stone-200/70 rounded-lg self-start md:self-auto"
          role="group"
          aria-label="Atlas display mode"
        >
          <button
            type="button"
            onClick={() => setViewMode('sliced')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'sliced'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            31 Bloom &amp; Leaf Pairs
          </button>
          <button
            type="button"
            onClick={() => setViewMode('plates')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'plates'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Source Plates ({masterPlates.length})
          </button>
        </div>
      </div>

      {viewMode === 'plates' ? (
        <section className="space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-2">
              <h2 className="text-xl font-semibold text-stone-900">
                Style-Anchored Botanical Plates &amp; Split Pipeline
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed">
                All 31 flower-and-foliage diptychs were illustrated against the shared botanical
                style anchor, then separated into transparent, bottom-aligned PNG pairs via{' '}
                <span className="font-mono text-stone-800">scripts/split-flora-diptychs.ts</span>{' '}
                (which also supports exact midpoint splitting <span className="font-mono">x = width / 2</span>{' '}
                for individual 16:9 diptychs produced by{' '}
                <span className="font-mono text-stone-800">scripts/generate-flora-diptychs.ts</span>).
              </p>
            </div>
            <dl className="lg:col-span-4 divide-y divide-stone-200 border-y border-stone-200 text-xs">
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-stone-500">Cutout Pairs</dt>
                <dd className="font-mono text-stone-900">01..31_flower / _leaf.png</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-stone-500">Resolution</dt>
                <dd className="font-mono text-stone-900">440×440 transparent PNG</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-stone-500">Foliage Ground</dt>
                <dd className="font-mono text-stone-900">{theme.cardBackBackground}</dd>
              </div>
            </dl>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {masterPlates.map((plateUrl, idx) => (
              <figure
                key={plateUrl}
                className="rounded-xl border border-stone-200 bg-white p-4 space-y-2.5"
              >
                <img
                  src={plateUrl}
                  alt={`Botanical master plate ${idx + 1} showing paired flowers and leaves`}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto rounded-lg border border-stone-100"
                />
                <figcaption className="text-xs text-stone-500 font-serif italic">
                  Plate {idx + 1} of {masterPlates.length} — Paired botanical specimens (top row blooms, bottom row matching leaves).
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          {/* Leaf Family Category Filter */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by leaf silhouette family">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                categoryFilter === 'all'
                  ? 'border-[#173B2B] bg-[#173B2B] text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              All Families ({theme.symbols.length})
            </button>
            {categories.map((cat) => {
              const catCount = theme.symbols.filter((s) => s.category === cat).length;
              const isSelected = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-[#173B2B] bg-[#173B2B] text-white'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {cat} ({catCount})
                </button>
              );
            })}
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
            data-testid="atlas-symbol-grid"
          >
            {visibleSymbols.map((sym) => {
              const count = frequencies[sym.id] ?? 0;
              return (
                <button
                  key={sym.id}
                  type="button"
                  onClick={() => onFilterSymbolInStudio(sym.id)}
                  className="group text-left rounded-xl border border-stone-200 bg-white p-4 transition-transform duration-150 hover:-translate-y-0.5 hover:border-stone-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173B2B]"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-stone-400 mb-2.5 tabular-nums">
                    <span>#{String(sym.id + 1).padStart(2, '0')}</span>
                    <span className="truncate ml-2">{sym.category}</span>
                  </div>

                  {/* Side-by-side Bloom (Ivory) & Foliage (Parchment) */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="aspect-square flex flex-col items-center justify-end rounded-lg bg-[#FDFCF9] border border-stone-200/80 p-2">
                      <img
                        src={sym.imageUrl}
                        alt={`${sym.name} bloom`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain object-bottom"
                      />
                    </div>
                    <div className="aspect-square flex flex-col items-center justify-end rounded-lg bg-[#F5F0E6] border border-[#D2C9B7] p-2">
                      <img
                        src={sym.leafImageUrl}
                        alt={`${sym.name} foliage`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain object-bottom"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-stone-900 truncate">{sym.name}</p>
                      <span className="font-mono text-xs text-stone-600 shrink-0 tabular-nums">
                        {count}×
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-serif italic text-stone-500 truncate">
                      {sym.latinName}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
