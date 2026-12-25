import { useMemo, useState } from 'react';
import { Clock, Users } from 'lucide-react';
import {
  buildPrintingInstructions,
  type DuplexBlankVariant,
  type PrintConfig,
  type SheetPlan,
} from '../lib/printLayout';
import { ALL_GAME_CATALOG, GAME_CREATOR_NAME, GAME_TAGLINE } from '../lib/rulesData';
import hexariumCoverArtUrl from '../assets/images/hexarium_floral_cover_1798108504592.jpg';

interface PrintGuideSheetPreviewProps {
  plan: SheetPlan;
  config: PrintConfig;
  deckCount: number;
}

export function PrintGuideSheetPreview({
  plan,
  config,
  deckCount,
}: PrintGuideSheetPreviewProps) {
  const guide = useMemo(
    () => buildPrintingInstructions(plan, config, deckCount),
    [plan, config, deckCount],
  );

  const aspectRatio = `${plan.paper.widthMm} / ${plan.paper.heightMm}`;

  return (
    <div
      data-testid="print-guide-sheet-preview"
      className="w-full bg-white text-[#1C1917] select-text overflow-hidden"
      style={{ aspectRatio }}
    >
      <div className="h-full flex flex-col justify-between p-[5.4%] box-border">
        <div className="space-y-3">
          {/* Header */}
          <header className="flex items-start justify-between gap-3 border-b border-stone-300 pb-2">
            <div>
              <p className="font-mono text-[6.4px] sm:text-[7px] uppercase tracking-wider text-stone-500">
                Reference Sheet · Optional to Print
              </p>
              <h2 className="font-serif text-[14px] sm:text-[16px] font-bold text-[#173B2B] leading-tight mt-0.5">
                {guide.heading}
              </h2>
            </div>
            <span className="font-mono text-[6.8px] sm:text-[7.5px] text-stone-500 whitespace-nowrap pt-1">
              {guide.modeBadge}
            </span>
          </header>

          {/* Key Printer Settings Bar */}
          <div className="rounded border border-[#173B2B]/30 bg-[#F7F5F0] px-3 py-1.5 font-mono text-[6.4px] sm:text-[7px] text-[#173B2B] font-medium">
            {guide.quickSettings}
          </div>

          {/* Step-by-Step Printing Instructions */}
          <section className="space-y-1.5">
            <h3 className="font-serif text-[9.5px] sm:text-[10.5px] font-bold text-stone-900">
              1. Step-by-Step Printing Order
            </h3>
            <ol className="space-y-1.5 text-[7.2px] sm:text-[8px] leading-[1.42] text-stone-700 list-decimal pl-4">
              {guide.steps.map((step, idx) => (
                <li key={idx}>
                  <strong className="font-semibold text-stone-900">{step.lead}</strong>{' '}
                  {step.body}
                </li>
              ))}
            </ol>
          </section>

          {/* Cutting, Cardstock & Game Tokens Guide */}
          <section className="rounded-md border border-stone-200 bg-[#F7F5F0] p-3 space-y-1.5">
            <h3 className="font-serif text-[9.5px] sm:text-[10.5px] font-bold text-[#173B2B]">
              2. Cutting, Card Stock & Game Tokens Guide
            </h3>
            <ul className="space-y-1.5 text-[7px] sm:text-[7.7px] leading-[1.4] text-stone-700">
              {guide.cuttingAndTokensNotes.map((note, idx) => (
                <li key={idx}>
                  <strong className="font-semibold text-stone-900">{note.lead}</strong>{' '}
                  {note.body}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Quiet Footer */}
        <footer className="border-t border-stone-200 pt-1.5 flex items-center justify-between text-[6.5px] sm:text-[7.2px] font-mono text-stone-500">
          <span>{guide.sheetSummary}</span>
          <span>Page 1 of {plan.totalPages}</span>
        </footer>
      </div>
    </div>
  );
}

interface CoverSheetPreviewProps {
  plan: SheetPlan;
  config: PrintConfig;
  deckCount: number;
}

export function CoverSheetPreview({ plan, config, deckCount }: CoverSheetPreviewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const aspectRatio = `${plan.paper.widthMm} / ${plan.paper.heightMm}`;
  const isLetter = config.paperSize === 'letter';

  return (
    <div
      data-testid="cover-sheet-preview"
      className="w-full bg-[#FCFBF7] text-[#1C1917] select-none overflow-hidden"
      style={{ aspectRatio }}
    >
      <div className="h-full flex flex-col p-[4.8%] box-border">
        {/* Refined botanical double-line editorial border */}
        <div className="h-full border border-[#D6D1C4] p-[1.2%] flex flex-col">
          <div className="h-full border border-[#173B2B]/35 px-[5%] py-[3.8%] flex flex-col justify-between">
            {/* Top Game Title Lockup */}
            <header className="text-center space-y-1">
              <p className="font-mono text-[6px] sm:text-[6.8px] tracking-[0.22em] text-stone-500">
                {deckCount} DOUBLE-SIDED HEX CARDS · 12 GAME MODES
              </p>
              <h2 className="font-serif text-[26px] sm:text-[32px] leading-none font-bold tracking-[0.14em] text-[#173B2B] pt-0.5">
                HEXARIUM
              </h2>
              <p className="text-[7.2px] sm:text-[8.2px] text-stone-600 tracking-wide">
                {GAME_TAGLINE}
              </p>
              <div className="mx-auto pt-0.5 flex items-center justify-center gap-2 max-w-[58%]">
                <span className="h-px flex-1 bg-[#C4841D]/45" />
                <span className="h-1.5 w-1.5 rotate-45 border border-[#C4841D]/70" />
                <span className="h-px flex-1 bg-[#C4841D]/45" />
              </div>
            </header>

            {/* Centerpiece Floral Hexarium Artwork */}
            <div className="flex-1 flex items-center justify-center py-[1%] min-h-0">
              {!imgFailed ? (
                <img
                  src={hexariumCoverArtUrl}
                  alt="Floral-themed Hexarium botanical hexagonal medallion illustration"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className={`max-h-full w-auto object-contain mix-blend-multiply [mask-image:radial-gradient(closest-side,black_82%,transparent_100%)] ${
                    isLetter ? 'max-w-[66%]' : 'max-w-[74%]'
                  }`}
                />
              ) : (
                <div className="w-[68%] aspect-[4/3] rounded-lg border border-[#D6D1C4] bg-[#F5F1E7] flex flex-col items-center justify-center text-center p-4">
                  <span className="font-serif text-lg font-semibold text-[#173B2B]">Hexarium</span>
                  <span className="text-[9px] text-stone-500 mt-1">Botanical Floral Edition</span>
                </div>
              )}
            </div>

            {/* Bottom Keepable Game Overview, All 12 Games & Creator Attribution */}
            <section
              aria-label="Included game modes and creator"
              className="space-y-1.5"
            >
              {/* Overall Tabletop Box Specs Strip */}
              <div className="flex items-center justify-center gap-3.5 text-[6.6px] sm:text-[7.4px] font-medium text-[#173B2B]">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" aria-hidden="true" />
                  1–6 Players
                </span>
                <span className="text-stone-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" aria-hidden="true" />
                  10–30 min
                </span>
                <span className="text-stone-300" aria-hidden="true">
                  ·
                </span>
                <span>{deckCount} Double-Sided Cards &amp; 88 Tokens</span>
              </div>

              {/* 12-Game Catalog Panel */}
              <div className="rounded border border-[#D6D1C4] bg-[#F5F1E7]/90 px-[3%] py-[2%]">
                <div className="flex items-baseline justify-between border-b border-[#D6D1C4] pb-0.5 mb-1">
                  <h3 className="font-serif text-[8px] sm:text-[8.8px] font-bold text-[#173B2B]">
                    Included Game Modes (12)
                  </h3>
                  <span className="font-mono text-[5.4px] sm:text-[6px] text-stone-500">
                    01–08 Classic Bloom · 09–12 Botanical Foliage
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-3.5 gap-y-[2.5px]">
                  {ALL_GAME_CATALOG.map((game) => (
                    <div
                      key={game.number}
                      className="flex items-center justify-between gap-1 text-[5.6px] sm:text-[6.2px] leading-tight border-b border-[#D6D1C4]/40 pb-[2px]"
                    >
                      <span className="truncate text-stone-900">
                        <span
                          className={`font-mono font-semibold mr-1 ${
                            game.edition === 'botanical' ? 'text-[#9A6312]' : 'text-[#173B2B]'
                          }`}
                        >
                          {game.number}
                        </span>
                        <span className="font-medium">{game.title}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[5.1px] sm:text-[5.7px] text-stone-600 whitespace-nowrap shrink-0 tabular-nums">
                        <span className="inline-flex items-center gap-0.5">
                          <Users className="h-1.5 w-1.5 text-[#173B2B]" aria-hidden="true" />
                          {game.players.replace(' Players', '')}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="h-1.5 w-1.5 text-[#173B2B]" aria-hidden="true" />
                          {game.estimatedTime}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Game Creator Credit */}
              <p className="text-center font-serif text-[7.4px] sm:text-[8.2px] text-stone-700 tracking-wide pt-0.5">
                A game by <span className="font-semibold text-[#173B2B]">{GAME_CREATOR_NAME}</span>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DuplexBlankSheetPreviewProps {
  plan: SheetPlan;
  variant: DuplexBlankVariant;
}

export function DuplexBlankSheetPreview({ plan, variant }: DuplexBlankSheetPreviewProps) {
  const aspectRatio = `${plan.paper.widthMm} / ${plan.paper.heightMm}`;

  if (variant === 'cover-back') {
    // Exact same archival cream color and botanical double-line border as the Cover Page, completely blank inside
    return (
      <div
        data-testid="cover-back-blank-preview"
        aria-label="Blank bordered back of cover page"
        className="w-full bg-[#FCFBF7] select-none overflow-hidden"
        style={{ aspectRatio }}
      >
        <div className="h-full flex flex-col p-[4.8%] box-border">
          <div className="h-full border border-[#D6D1C4] p-[1.2%] flex flex-col">
            <div className="h-full border border-[#173B2B]/35" />
          </div>
        </div>
      </div>
    );
  }

  // Plain blank back page for non-cover duplex alignment (e.g. back of Print Guide)
  return (
    <div
      data-testid="duplex-blank-preview"
      aria-label="Blank duplex alignment page"
      className="w-full bg-white select-none overflow-hidden"
      style={{ aspectRatio }}
    />
  );
}
