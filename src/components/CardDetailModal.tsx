import { useEffect, useState } from 'react';
import { X, ArrowLeftRight, FlipHorizontal2 } from 'lucide-react';
import { HEX_EDGES_GEOMETRY, mirrorHexEdgesForBack, type HexCard } from '../lib/deckMath';
import type { CardTheme } from '../themes';
import { HexCardSvg, type HexCardFace } from './HexCardSvg';

interface CardDetailModalProps {
  card: HexCard;
  twinCard: HexCard | null;
  theme: CardTheme;
  initialFace?: HexCardFace;
  forgivingBackBleed?: boolean;
  showWedgeDividers?: boolean;
  onClose: () => void;
  onSelectCard: (card: HexCard) => void;
  onCompareInMatcher: (cardA: HexCard, cardB: HexCard) => void;
}

export function CardDetailModal({
  card,
  twinCard,
  theme,
  initialFace = 'front',
  forgivingBackBleed = true,
  showWedgeDividers = true,
  onClose,
  onSelectCard,
  onCompareInMatcher,
}: CardDetailModalProps) {
  const [face, setFace] = useState<HexCardFace>(initialFace);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const displayedEdges = face === 'back' ? mirrorHexEdgesForBack(card.edges) : card.edges;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-xl border border-stone-200 bg-[#FAF8F4] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 bg-white shrink-0">
          <div>
            <p className="text-xs font-mono text-stone-500">
              Card #{String(card.cardNumber).padStart(2, '0')} · Plane Line {card.baseLineId + 1} of 30 ·{' '}
              {card.placementType === 'rearranged' ? 'Rearranged Placement Twin' : 'Original Base Placement'}
            </p>
            <h2 id="card-modal-title" className="text-xl font-semibold text-stone-900 mt-0.5">
              Double-Sided Hexagonal Edge Breakdown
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 overflow-y-auto">
          <div className="lg:col-span-7 flex flex-col items-center justify-between gap-4 rounded-lg border border-stone-200 bg-white p-5 sm:p-6">
            <div className="inline-flex items-center p-1 bg-stone-100 rounded-lg" role="group" aria-label="Card side">
              <button
                type="button"
                onClick={() => setFace('front')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  face === 'front' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                }`}
              >
                Bloom Front
              </button>
              <button
                type="button"
                onClick={() => setFace('back')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  face === 'back' ? 'bg-[#F5F0E6] text-stone-900 shadow-xs' : 'text-stone-600'
                }`}
              >
                Foliage Back
              </button>
            </div>

            <HexCardSvg
              card={card}
              theme={theme}
              face={face}
              showWedgeDividers={showWedgeDividers}
              showCutBorder={face === 'back' ? !forgivingBackBleed : true}
              borderlessBleed={face === 'back' && forgivingBackBleed}
              className="w-full max-w-[540px] h-auto"
            />

            <button
              type="button"
              onClick={() => setFace((f) => (f === 'front' ? 'back' : 'front'))}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173B2B] hover:underline"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              {face === 'front' ? 'Flip left-to-right to Foliage Back' : 'Flip left-to-right to Bloom Front'}
            </button>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                {face === 'front'
                  ? 'Bloom Front — Clockwise Wedge Assignments'
                  : 'Foliage Back — Mirrored Clockwise Wedge Assignments'}
              </h3>
              <dl className="divide-y divide-stone-200 border-y border-stone-200">
                {HEX_EDGES_GEOMETRY.map((edge) => {
                  const sym = theme.symbols[displayedEdges[edge.edgeIndex]];
                  return (
                    <div
                      key={edge.edgeIndex}
                      className="flex items-center justify-between py-2 gap-3 text-sm"
                    >
                      <dt className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center gap-1 shrink-0">
                          <img
                            src={sym.imageUrl}
                            alt={`${sym.name} flower`}
                            referrerPolicy="no-referrer"
                            className={`h-7 w-7 object-contain rounded p-0.5 ${
                              face === 'front' ? 'bg-stone-100 ring-1 ring-[#173B2B]/30' : 'opacity-65'
                            }`}
                          />
                          <img
                            src={sym.leafImageUrl}
                            alt={`${sym.name} leaf`}
                            referrerPolicy="no-referrer"
                            className={`h-7 w-7 object-contain rounded p-0.5 ${
                              face === 'back' ? 'bg-[#F5F0E6] ring-1 ring-[#7A6E5B]/50' : 'bg-[#F5F0E6]/60 opacity-75'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-stone-900 truncate leading-tight">{sym.name}</p>
                          <p className="text-[11px] font-serif italic text-stone-500 truncate">
                            {sym.latinName}
                          </p>
                        </div>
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
                    Identical 6 species with 0 shared adjacent neighbors around the hexagon.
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
