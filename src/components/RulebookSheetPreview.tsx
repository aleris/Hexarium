import { Clock, Users } from 'lucide-react';
import { computeDealBreakdown, scoreMultiEdgeLink } from '../lib/deckMath';
import type { GameDiagramId } from '../lib/gameDiagrams';
import type { PaperSizeId } from '../lib/printLayout';
import {
  ADDITIONAL_GAME_MODES,
  GAME_1_META,
  GAME_1_STEPS,
  GAME_1_VERIFICATION,
  GAME_2_CLOSING_STEPS,
  GAME_2_INTRO_STEPS,
  GAME_2_META,
  GAME_2_VERIFICATION,
  GAME_TAGLINE,
  RULEBOOK_PAGE_COUNT,
  type GameModeSpec,
} from '../lib/rulesData';
import { GameDiagramSvg } from './GameDiagramSvg';

interface RulebookSheetPreviewProps {
  page: 1 | 2 | 3 | 4;
  deckCount: number;
  paperSize: PaperSizeId;
}

function GameMetaLine({
  prefix,
  players,
  estimatedTime,
  pacing,
}: {
  prefix?: string;
  players: string;
  estimatedTime: string;
  pacing: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[6px] sm:text-[6.6px] font-mono uppercase tracking-wide text-[#173B2B] font-semibold">
      {prefix && <span>{prefix}</span>}
      <span className="inline-flex items-center gap-0.5">
        <Users className="h-2.5 w-2.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
        {players}
      </span>
      <span className="inline-flex items-center gap-0.5">
        <Clock className="h-2.5 w-2.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
        {estimatedTime}
      </span>
      <span className="text-stone-500 font-normal normal-case tracking-normal">· {pacing}</span>
    </div>
  );
}

function ModeColumn({ mode }: { mode: GameModeSpec }) {
  return (
    <div className="space-y-2">
      <div>
        <GameMetaLine
          prefix={`Game ${mode.number}`}
          players={mode.players}
          estimatedTime={mode.estimatedTime}
          pacing={mode.pacing}
        />
        <h3 className="font-serif text-[10.5px] sm:text-[11.5px] font-bold text-stone-900 mt-0.5 leading-tight">
          {mode.title}
        </h3>
        <ol className="mt-1 space-y-0.5 text-[6.7px] sm:text-[7.3px] leading-[1.32] text-stone-700 list-decimal pl-3">
          {mode.steps.map((step, idx) => (
            <li key={idx}>
              <strong className="font-semibold text-stone-900">{step.lead}</strong> {step.body}
            </li>
          ))}
        </ol>
      </div>

      <GameDiagramSvg gameId={mode.number as GameDiagramId} />

      <div className="rounded border border-stone-200 bg-[#F7F5F0] p-1.5 space-y-0.5">
        <p className="font-serif text-[8px] sm:text-[8.5px] font-bold text-[#173B2B]">
          Game {Number(mode.number)} Rule Notes
        </p>
        <ul className="space-y-0.5 text-[6.4px] sm:text-[7px] leading-[1.3] text-stone-700">
          {mode.notes.map((n, idx) => (
            <li key={idx}>
              <strong className="font-semibold text-stone-900">{n.lead}</strong> {n.body}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function RulebookSheetPreview({
  page,
  deckCount,
  paperSize,
}: RulebookSheetPreviewProps) {
  const aspectClass = paperSize === 'a4' ? 'aspect-[210/297]' : 'aspect-[215.9/279.4]';
  const page2Modes = ADDITIONAL_GAME_MODES.slice(0, 2);
  const page3Modes = ADDITIONAL_GAME_MODES.slice(2, 4);
  const page4Modes = ADDITIONAL_GAME_MODES.slice(4, 6);

  const pageSubtitle =
    page === 1
      ? 'Real-Time Hex Race · Tactical Multi-Link'
      : page === 2
        ? 'Honeycomb Territory · Twin Blossom Chain'
        : page === 3
          ? 'Garden Architect · Hive Sabotage'
          : 'Autumn Containment · Silent Pollination';

  return (
    <div
      data-testid={`rules-sheet-preview-page-${page}`}
      role="region"
      aria-label={`Printable rulebook sheet preview: Page ${page} of ${RULEBOOK_PAGE_COUNT}`}
      className={`w-full ${aspectClass} bg-white flex flex-col justify-between p-[5%] text-[#1C1917] select-text overflow-hidden`}
    >
      {/* Top Rulebook Header */}
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-stone-300 pb-1.5">
          <div>
            <h2 className="font-serif text-[13.5px] sm:text-[15px] font-bold text-[#173B2B] leading-tight">
              Hexarium
            </h2>
            <p className="text-[7.5px] sm:text-[8.5px] text-stone-500 mt-0.5">{pageSubtitle}</p>
          </div>
          <span className="text-[7.5px] sm:text-[8.5px] font-mono text-stone-500 whitespace-nowrap pt-0.5">
            Rulebook · Page {page} of {RULEBOOK_PAGE_COUNT}
          </span>
        </div>

        {/* Page Body */}
        {page === 1 ? (
          <div className="grid grid-cols-2 gap-3.5 pt-2.5">
            {/* Left Column: Game 1 + Diagram 01 + Verification + Deal Table */}
            <div className="space-y-1.5">
              <div>
                <GameMetaLine
                  players={GAME_1_META.players}
                  estimatedTime={GAME_1_META.estimatedTime}
                  pacing={GAME_1_META.pacing}
                />
                <h3 className="font-serif text-[10.5px] sm:text-[11.2px] font-bold text-stone-900 mt-0.5">
                  Game 01: {GAME_1_META.title}
                </h3>
                <ol className="mt-1 space-y-0.5 text-[6.4px] sm:text-[7px] leading-[1.28] text-stone-700 list-decimal pl-3">
                  {GAME_1_STEPS.map((s, idx) => (
                    <li key={idx}>
                      <strong className="font-semibold text-stone-900">{s.lead}</strong> {s.body}
                    </li>
                  ))}
                </ol>
              </div>

              <GameDiagramSvg gameId="01" />

              <div className="rounded border border-stone-200 bg-[#F7F5F0] p-1.5 space-y-0.5">
                <p className="font-serif text-[7.8px] sm:text-[8.2px] font-bold text-[#173B2B]">
                  Game 1 Rule Notes & Edge Cases
                </p>
                <ul className="space-y-0.5 text-[6.1px] sm:text-[6.6px] leading-[1.26] text-stone-700">
                  {GAME_1_VERIFICATION.map((n, idx) => (
                    <li key={idx}>
                      <strong className="font-semibold text-stone-900">{n.lead}</strong> {n.body}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="font-serif text-[7.8px] sm:text-[8.2px] font-bold text-stone-900 mb-0.5">
                  Deal Table ({deckCount}-Card Deck)
                </p>
                <table className="w-full text-[6.2px] sm:text-[6.8px] text-stone-700 border-collapse">
                  <thead>
                    <tr className="border-b border-stone-300 text-stone-500 text-left">
                      <th className="py-0.5 font-semibold">Players</th>
                      <th className="py-0.5 font-semibold">Center</th>
                      <th className="py-0.5 font-semibold">Per Player</th>
                      <th className="py-0.5 font-semibold">Set Aside</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {[2, 3, 4, 5, 6].map((p) => {
                      const d = computeDealBreakdown(deckCount, p);
                      return (
                        <tr key={p}>
                          <td className="py-[1px] font-medium">{p} Players</td>
                          <td className="py-[1px] font-mono">{d.centerCards}</td>
                          <td className="py-[1px] font-mono">{d.cardsPerPlayer} cards</td>
                          <td className="py-[1px]">
                            {d.setAsideCards === 0 ? 'None (Exact)' : `${d.setAsideCards} cards`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Column: Game 2 + Quadratic Scoring + Diagram 02 + Verification */}
            <div className="space-y-2">
              <div>
                <GameMetaLine
                  players={GAME_2_META.players}
                  estimatedTime={GAME_2_META.estimatedTime}
                  pacing={GAME_2_META.pacing}
                />
                <h3 className="font-serif text-[10.5px] sm:text-[11.2px] font-bold text-stone-900 mt-0.5">
                  Game 02: {GAME_2_META.title}
                </h3>
                <ol className="mt-1 space-y-0.5 text-[6.6px] sm:text-[7.2px] leading-[1.3] text-stone-700 list-decimal pl-3">
                  {[...GAME_2_INTRO_STEPS, ...GAME_2_CLOSING_STEPS].map((s, idx) => (
                    <li key={idx}>
                      <strong className="font-semibold text-stone-900">{s.lead}</strong> {s.body}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="grid grid-cols-4 gap-1 rounded border border-[#173B2B] bg-white py-1 px-1 text-center">
                {[
                  { edges: 0, label: 'Deadlock' },
                  { edges: 1, label: '1 Edge' },
                  { edges: 2, label: '2 Edges' },
                  { edges: 3, label: '3 Edges' },
                ].map((tier) => {
                  const pts = scoreMultiEdgeLink(tier.edges);
                  return (
                    <div key={tier.edges}>
                      <p className="text-[6px] sm:text-[6.6px] text-stone-500">{tier.label}</p>
                      <p className="font-serif text-[9px] sm:text-[10px] font-bold text-[#173B2B]">
                        {pts} {pts === 1 ? 'pt' : 'pts'}
                      </p>
                    </div>
                  );
                })}
              </div>

              <GameDiagramSvg gameId="02" />

              <div className="rounded border border-stone-200 bg-[#F7F5F0] p-1.5 space-y-0.5">
                <p className="font-serif text-[7.8px] sm:text-[8.4px] font-bold text-[#173B2B]">
                  Game 2 Rule Notes & Variants
                </p>
                <ul className="space-y-0.5 text-[6.4px] sm:text-[7px] leading-[1.3] text-stone-700">
                  {GAME_2_VERIFICATION.map((n, idx) => (
                    <li key={idx}>
                      <strong className="font-semibold text-stone-900">{n.lead}</strong> {n.body}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : page === 2 ? (
          <div className="pt-2.5 grid grid-cols-2 gap-4">
            {page2Modes.map((mode) => (
              <ModeColumn key={mode.number} mode={mode} />
            ))}
          </div>
        ) : page === 3 ? (
          <div className="pt-2.5 grid grid-cols-2 gap-4">
            {page3Modes.map((mode) => (
              <ModeColumn key={mode.number} mode={mode} />
            ))}
          </div>
        ) : (
          <div className="pt-2.5 grid grid-cols-2 gap-4">
            {page4Modes.map((mode) => (
              <ModeColumn key={mode.number} mode={mode} />
            ))}
          </div>
        )}
      </div>

      {/* Bottom Rulebook Footer */}
      <div className="border-t border-stone-200 pt-1 flex items-center justify-between text-[6.8px] sm:text-[7.5px] text-stone-500">
        <span>Hexarium · {GAME_TAGLINE}</span>
      </div>
    </div>
  );
}

