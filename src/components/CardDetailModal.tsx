import { useEffect } from 'react';
import { X, ArrowLeftRight } from 'lucide-react';
import { HEX_EDGES_GEOMETRY, type HexCard } from '../lib/deckMath';
import type { CardTheme } from '../themes';
import { HexCardSvg } from './HexCardSvg';

interface CardDetailModalProps {
  card: HexCard;
  twinCard: HexCard | null;
  theme: CardTheme;
  onClose: () => void;
  onSelectCard: (card: HexCard) => void;
  onCompareInMatcher: (cardA: HexCard, cardB: HexCard) => void;
}

export function CardDetailModal({
  card,
  twinCard,
  theme,
  onClose,
  onSelectCard,
  onCompareInMatcher,
}: CardDetailModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-xl border border-stone-200 bg-[#FAF8F4] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 bg-white">
          <div>
            <p className="text-xs font-mono text-stone-500">
              Card #{String(card.cardNumber).padStart(2, '0')} · Plane Line {card.baseLineId + 1} of 30 ·{' '}
              {card.placementType === 'rearranged' ? 'Rearranged Placement Twin' : 'Original Base Placement'}
            </p>
            <h2 id="card-modal-title" className="text-xl font-semibold text-stone-900 mt-0.5">
              Hexagonal Edge Breakdown
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close card details"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
          <div className="md:col-span-5 flex flex-col items-center justify-center rounded-lg border border-stone-200 bg-white p-5">
            <HexCardSvg card={card} theme={theme} className="w-full max-w-[260px] h-auto" />
            <p className="mt-3 text-xs text-stone-500 text-center">
              Every symbol base sits flush along its outer hexagon edge.
            </p>
          </div>

          <div className="md:col-span-7 flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                Clockwise Wedge Assignments (1/6 Regions)
              </h3>
              <dl className="divide-y divide-stone-200 border-y border-stone-200">
                {HEX_EDGES_GEOMETRY.map((edge) => {
                  const sym = theme.symbols[card.edges[edge.edgeIndex]];
                  return (
                    <div
                      key={edge.edgeIndex}
                      className="flex items-center justify-between py-2.5 gap-3 text-sm"
                    >
                      <dt className="flex items-center gap-3 min-w-0">
                        <img
                          src={sym.imageUrl}
                          alt={sym.name}
                          referrerPolicy="no-referrer"
                          className="h-7 w-7 object-contain shrink-0"
                        />
                        <span className="font-medium text-stone-900 truncate">{sym.name}</span>
                      </dt>
                      <dd className="text-xs font-mono text-stone-500 whitespace-nowrap shrink-0 tabular-nums">
                        {edge.label} · {edge.imageRotationDeg}°
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            {twinCard ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-900">
                    Same-Symbol Twin: Card #{String(twinCard.cardNumber).padStart(2, '0')}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Identical 6 flowers with 0 shared adjacent neighbors around the hexagon.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectCard(twinCard)}
                    className="px-3 py-2 text-xs font-medium text-stone-700 border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap"
                  >
                    Inspect #{String(twinCard.cardNumber).padStart(2, '0')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCompareInMatcher(card, twinCard);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#173B2B] rounded-lg hover:bg-[#1E4D38] transition-colors whitespace-nowrap"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Compare Pair
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-stone-500">
                Single-copy card in the 57-card deck (one of the 3 base cards printed once to reach 57 total cards for 4 players).
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
