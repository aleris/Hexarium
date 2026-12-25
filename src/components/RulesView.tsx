import { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Download, Printer, Check, Users, Clock } from 'lucide-react';
import {
  computeDealBreakdown,
  scoreMultiEdgeLink,
  type HexCard,
} from '../lib/deckMath';
import { GAME_DIAGRAMS, type GameDiagramId } from '../lib/gameDiagrams';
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
  RULEBOOK_PAGE_COUNT,
} from '../lib/rulesData';
import type { CardTheme } from '../themes';
import { GameDiagramSvg } from './GameDiagramSvg';

interface RulesViewProps {
  deck: HexCard[];
  theme: CardTheme;
  paperSize: PaperSizeId;
  onChangePaperSize: (size: PaperSizeId) => void;
  onDownloadRulesPdf: () => string;
}

function RuleDiagramCard({ gameId }: { gameId: GameDiagramId }) {
  const spec = GAME_DIAGRAMS[gameId];
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <p className="text-xs font-mono text-stone-500 mb-3">{spec.title}</p>
      <GameDiagramSvg gameId={gameId} />
      <p className="mt-2.5 text-xs text-stone-500 leading-relaxed">{spec.caption}</p>
    </div>
  );
}

function GameHeaderMeta({
  number,
  players,
  estimatedTime,
  pacing,
}: {
  number: string;
  players: string;
  estimatedTime: string;
  pacing: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-stone-600">
      <span className="font-semibold text-[#173B2B]">Game {number}</span>
      <span className="text-stone-300" aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1.5 text-stone-800">
        <Users className="h-3.5 w-3.5 text-[#173B2B]" aria-hidden="true" />
        {players}
      </span>
      <span className="inline-flex items-center gap-1.5 text-stone-800">
        <Clock className="h-3.5 w-3.5 text-[#173B2B]" aria-hidden="true" />
        {estimatedTime}
      </span>
      <span className="text-stone-300" aria-hidden="true">·</span>
      <span className="text-stone-500">{pacing}</span>
    </div>
  );
}

export function RulesView({
  deck,
  paperSize,
  onChangePaperSize,
  onDownloadRulesPdf,
}: RulesViewProps) {
  const [playerCount, setPlayerCount] = useState(4);
  const [downloadedRulesFile, setDownloadedRulesFile] = useState<string | null>(null);

  const deal = useMemo(
    () => computeDealBreakdown(deck.length, playerCount),
    [deck.length, playerCount],
  );

  const handleExportRulesPdf = () => {
    const filename = onDownloadRulesPdf();
    setDownloadedRulesFile(filename);
  };

  return (
    <div className="space-y-12 print:space-y-8">
      {/* Header, Print Actions & Interactive Deal Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-stone-200 pb-10 print:pb-6">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-mono text-stone-500">
              Rulebook · Hexarium {deck.length}-Card Edition
            </p>
            <h1 className="mt-2 text-3xl lg:text-4xl font-semibold text-stone-900">
              Game Rules
            </h1>
            <p className="mt-3 text-base text-stone-600 leading-relaxed max-w-prose">
              Twelve ways to play Hexarium—eight Classic Bloom modes (each including an
              optional Botanical Foliage Variant) plus four Botanical Foliage modes built
              around matching flowers to their true leaves.
            </p>
          </div>

          {/* Printable Rules Export & Browser Print Controls */}
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={handleExportRulesPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#173B2B] rounded-lg hover:bg-[#1E4D38] transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Rules PDF ({RULEBOOK_PAGE_COUNT} pages)
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 border border-stone-300 bg-white rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              Print Rules
            </button>

            <div
              className="inline-flex items-center p-1 bg-stone-200/70 rounded-lg"
              role="group"
              aria-label="Rulebook PDF paper format"
            >
              {(['a4', 'letter'] as PaperSizeId[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onChangePaperSize(size)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    paperSize === size
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {size === 'a4' ? 'A4' : 'US Letter'}
                </button>
              ))}
            </div>
          </div>

          {downloadedRulesFile && (
            <div
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-900/20 bg-emerald-950/[0.04] px-3.5 py-2 text-xs text-[#173B2B] print:hidden"
              role="status"
            >
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>
                Downloaded <strong className="font-mono">{downloadedRulesFile}</strong> ({RULEBOOK_PAGE_COUNT}-page
                formatted rulebook).
              </span>
            </div>
          )}
        </div>

        {/* Interactive Player Deal Verifier */}
        <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-stone-900">
              Deal Calculator ({deck.length} Cards)
            </h2>
            <div className="inline-flex items-center p-0.5 bg-stone-100 rounded-lg print:hidden">
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPlayerCount(n)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors ${
                    playerCount === n
                      ? 'bg-white text-stone-900 shadow-xs font-semibold'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {n}P
                </button>
              ))}
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-3 text-center border-t border-stone-100 pt-3">
            <div>
              <dt className="text-[11px] text-stone-500">Table Center</dt>
              <dd className="mt-0.5 text-lg font-mono font-semibold text-stone-900 tabular-nums">
                {deal.centerCards}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-stone-500">Per Player</dt>
              <dd className="mt-0.5 text-lg font-mono font-semibold text-[#173B2B] tabular-nums">
                {deal.cardsPerPlayer}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-stone-500">Set Aside</dt>
              <dd className="mt-0.5 text-lg font-mono font-semibold text-stone-900 tabular-nums">
                {deal.setAsideCards}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-stone-500">
            {deal.setAsideCards === 0
              ? `Exact even deal for ${playerCount} players: all ${deck.length} cards are in play.`
              : `For ${playerCount} players, set ${deal.setAsideCards} card${deal.setAsideCards > 1 ? 's' : ''} back in the box so every player deals exactly ${deal.cardsPerPlayer}.`}
          </p>
        </div>
      </section>

      {/* GAME 1 */}
      <section id="game-01" className="scroll-mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <GameHeaderMeta
              number={GAME_1_META.number}
              players={GAME_1_META.players}
              estimatedTime={GAME_1_META.estimatedTime}
              pacing={GAME_1_META.pacing}
            />
            <h2 className="mt-1.5 text-2xl lg:text-3xl font-semibold text-stone-900">
              {GAME_1_META.title}
            </h2>
          </div>

          <ol className="space-y-3 text-[15px] leading-relaxed text-stone-700 max-w-prose list-decimal pl-5">
            {GAME_1_STEPS.map((step, idx) => (
              <li key={idx}>
                <strong className="font-semibold text-stone-900">{step.lead}</strong> {step.body}
              </li>
            ))}
          </ol>
        </div>

        {/* Diagram + Rule Notes Panel for Game 1 */}
        <aside className="lg:col-span-5 space-y-5">
          <RuleDiagramCard gameId="01" />

          <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#173B2B]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <h3 className="text-sm font-semibold">Game 1 Rule Notes &amp; Foliage Variant</h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Clarify these table details before dealing your first round:
            </p>
            <ul className="space-y-2.5 text-xs text-stone-700 leading-relaxed border-t border-stone-100 pt-3">
              {GAME_1_VERIFICATION.map((note, idx) => (
                <li key={idx}>
                  <strong className="font-semibold text-stone-900">{note.lead}</strong> {note.body}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </section>

      <hr className="border-stone-200" />

      {/* GAME 2 */}
      <section id="game-02" className="scroll-mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <GameHeaderMeta
              number={GAME_2_META.number}
              players={GAME_2_META.players}
              estimatedTime={GAME_2_META.estimatedTime}
              pacing={GAME_2_META.pacing}
            />
            <h2 className="mt-1.5 text-2xl lg:text-3xl font-semibold text-stone-900">
              {GAME_2_META.title}
            </h2>
          </div>

          <ol className="space-y-3 text-[15px] leading-relaxed text-stone-700 max-w-prose list-decimal pl-5">
            {GAME_2_INTRO_STEPS.map((step, idx) => (
              <li key={idx}>
                <strong className="font-semibold text-stone-900">{step.lead}</strong> {step.body}
              </li>
            ))}
          </ol>

          {/* Quadratic Scoring Strip */}
          <div className="grid grid-cols-4 gap-3 rounded-xl border border-stone-200 bg-white p-4">
            {[
              { edges: 0, label: 'Deadlock' },
              { edges: 1, label: '1 Edge' },
              { edges: 2, label: '2 Edges' },
              { edges: 3, label: '3 Edges' },
            ].map((tier) => (
              <div key={tier.edges} className="text-center">
                <p className="text-xs text-stone-500">{tier.label}</p>
                <p className="mt-1 text-xl font-mono font-semibold text-stone-900 tabular-nums">
                  {scoreMultiEdgeLink(tier.edges)}{' '}
                  <span className="text-xs font-sans font-normal text-stone-500">
                    {scoreMultiEdgeLink(tier.edges) === 1 ? 'pt' : 'pts'}
                  </span>
                </p>
              </div>
            ))}
          </div>

          <ol
            start={4}
            className="space-y-3 text-[15px] leading-relaxed text-stone-700 max-w-prose list-decimal pl-5"
          >
            {GAME_2_CLOSING_STEPS.map((step, idx) => (
              <li key={idx}>
                <strong className="font-semibold text-stone-900">{step.lead}</strong> {step.body}
              </li>
            ))}
          </ol>
        </div>

        {/* Illustrated Hex Pocket Diagram + Rule Notes */}
        <aside className="lg:col-span-5 space-y-5">
          <RuleDiagramCard gameId="02" />

          <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#173B2B]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <h3 className="text-sm font-semibold">Game 2 Rule Notes &amp; Foliage Variant</h3>
            </div>
            <ul className="space-y-2.5 text-xs text-stone-700 leading-relaxed">
              {GAME_2_VERIFICATION.map((note, idx) => (
                <li key={idx}>
                  <strong className="font-semibold text-stone-900">{note.lead}</strong> {note.body}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </section>

      {/* GAMES 03–12 (Classic Bloom 03–08 + Botanical Foliage 09–12) */}
      {ADDITIONAL_GAME_MODES.map((mode) => (
        <div key={mode.number} className="space-y-12 print:space-y-8">
          {mode.number === '09' ? (
            <div className="rounded-xl border border-[#CBBFA8] bg-[#EDE5D4]/65 px-6 py-5 space-y-1.5">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#9A6312]">
                Games 09–12 · Double-Sided Foliage Play
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#173B2B]">
                Botanical Foliage Modes
              </h2>
              <p className="text-sm text-stone-700 max-w-3xl leading-relaxed">
                Designed for botanically minded players, these four modes bring the parchment
                Foliage card backs into play—bridging flowers to their true leaves, flipping mature
                understory tiles into bloom, racing on leaf silhouettes alone, and orchestrating
                seasonal harvest cascades.
              </p>
            </div>
          ) : (
            <hr className="border-stone-200" />
          )}

          <section
            id={`game-${mode.number}`}
            className="scroll-mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-7 space-y-5">
              <div>
                <GameHeaderMeta
                  number={mode.number}
                  players={mode.players}
                  estimatedTime={mode.estimatedTime}
                  pacing={mode.pacing}
                />
                <h2 className="mt-1.5 text-2xl lg:text-3xl font-semibold text-stone-900">
                  {mode.title}
                </h2>
              </div>

              <ol className="space-y-3 text-[15px] leading-relaxed text-stone-700 max-w-prose list-decimal pl-5">
                {mode.steps.map((step, idx) => (
                  <li key={idx}>
                    <strong className="font-semibold text-stone-900">{step.lead}</strong>{' '}
                    {step.body}
                  </li>
                ))}
              </ol>
            </div>

            <aside className="lg:col-span-5 space-y-5">
              <RuleDiagramCard gameId={mode.number as GameDiagramId} />

              <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#173B2B]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <h3 className="text-sm font-semibold">
                    Game {Number(mode.number)} Rule Notes
                  </h3>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">{mode.summary}</p>
                <ul className="space-y-2.5 text-xs text-stone-700 leading-relaxed border-t border-stone-100 pt-3">
                  {mode.notes.map((note, idx) => (
                    <li key={idx}>
                      <strong className="font-semibold text-stone-900">{note.lead}</strong>{' '}
                      {note.body}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </section>
        </div>
      ))}
    </div>
  );
}
