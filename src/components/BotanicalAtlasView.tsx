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
  const [viewMode, setViewMode] = useState<'sliced' | 'sheet'>('sliced');

  const frequencies = useMemo(() => computeSymbolFrequencies(deck), [deck]);
  const minFreq = Math.min(...frequencies);
  const maxFreq = Math.max(...frequencies);

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-mono text-stone-500">
            Theme Folder: {theme.folderPath} · 31 Sliced Transparent PNGs
          </p>
          <h1 className="mt-1.5 text-3xl lg:text-4xl font-semibold text-stone-900">
            {theme.name} — Symbol Atlas
          </h1>
          <p className="mt-2 text-sm text-stone-600 max-w-2xl">
            {theme.description} Each symbol appears between{' '}
            <span className="font-mono text-stone-900">{minFreq}</span> and{' '}
            <span className="font-mono text-stone-900">{maxFreq}</span> times across the active{' '}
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
            31 Sliced Symbols
          </button>
          <button
            type="button"
            onClick={() => setViewMode('sheet')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'sheet'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Original 6×6 Master Sheet
          </button>
        </div>
      </div>

      {viewMode === 'sheet' ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-xl border border-stone-200 bg-white p-5">
            <img
              src={theme.masterSheetUrl}
              alt={`${theme.name} uncut 6 by 6 master sprite sheet`}
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded-lg border border-stone-100"
            />
            <p className="mt-3 text-xs text-stone-500 italic font-serif">
              Fig. 1 — Single-prompt 6×6 botanical master sheet stored in {theme.folderPath}master_sheet.jpg before slicing 31 highest-contrast specimens into transparent bottom-aligned PNGs.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="text-xl font-semibold text-stone-900">
                Modular Theme Folder Structure
              </h2>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                Every theme lives in its own isolated asset folder and TypeScript registry module,
                keeping the projective-plane deck engine and PDF renderer completely theme-agnostic.
              </p>
            </div>

            <dl className="divide-y divide-stone-200 border-y border-stone-200 text-xs">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-stone-500">Asset Directory</dt>
                <dd className="font-mono text-stone-900">{theme.folderPath}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-stone-500">Master Sheet</dt>
                <dd className="font-mono text-stone-900">master_sheet.jpg (1024×1024)</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-stone-500">Cut Symbols</dt>
                <dd className="font-mono text-stone-900">symbols/01..31.png (240×240)</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-stone-500">Theme Module</dt>
                <dd className="font-mono text-stone-900">src/themes/botanical/index.ts</dd>
              </div>
            </dl>

            <p className="text-xs text-stone-500 leading-relaxed">
              To add a second theme later (e.g. Ocean Creatures, Woodland Insects, or Celestial Objects),
              slice 31 transparent PNGs into a new sibling folder under{' '}
              <span className="font-mono text-stone-700">public/themes/&lt;name&gt;/</span> and register
              it in <span className="font-mono text-stone-700">src/themes/index.ts</span>.
            </p>
          </div>
        </section>
      ) : (
        <section>
          <div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
            data-testid="atlas-symbol-grid"
          >
            {theme.symbols.map((sym) => {
              const count = frequencies[sym.id] ?? 0;
              return (
                <button
                  key={sym.id}
                  type="button"
                  onClick={() => onFilterSymbolInStudio(sym.id)}
                  className="group text-left rounded-xl border border-stone-200 bg-white p-4 transition-transform duration-150 hover:-translate-y-0.5 hover:border-stone-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173B2B]"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-stone-400 mb-2 tabular-nums">
                    <span>#{String(sym.id + 1).padStart(2, '0')}</span>
                    <span>
                      R{sym.sheetCell.row + 1}·C{sym.sheetCell.col + 1}
                    </span>
                  </div>

                  <div className="aspect-square flex items-end justify-center rounded-lg bg-[#F7F5F0] p-3">
                    <img
                      src={sym.imageUrl}
                      alt={sym.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain object-bottom"
                    />
                  </div>

                  <div className="mt-3">
                    <p className="text-sm font-semibold text-stone-900 truncate">{sym.name}</p>
                    <p className="mt-0.5 text-xs text-stone-500 flex items-center justify-between gap-2">
                      <span className="truncate">{sym.colorGroup}</span>
                      <span className="font-mono text-stone-700 shrink-0 tabular-nums">
                        {count}×
                      </span>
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
