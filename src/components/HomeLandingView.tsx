import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Download,
  FlipHorizontal2,
  Layers,
  Printer,
  Users,
} from 'lucide-react';
import { HEX_EDGES_GEOMETRY, mirrorHexEdgesForBack, type HexCard } from '../lib/deckMath';
import {
  ALL_GAME_CATALOG,
  GAME_CREATOR_NAME,
  GAME_TAGLINE,
  RULEBOOK_PAGE_COUNT,
} from '../lib/rulesData';
import type { CardTheme } from '../themes';
import { HexCardSvg } from './HexCardSvg';
import hexariumCoverArtUrl from '../assets/images/hexarium_floral_cover_1798108504592.jpg';

interface HomeLandingViewProps {
  deck: HexCard[];
  theme: CardTheme;
  isExporting: boolean;
  exportProgress: number;
  onDownloadPdf: () => void;
  onNavigateToStudio: () => void;
  onNavigateToPrint: () => void;
  onNavigateToAtlas: () => void;
  onNavigateToRules: (gameNumber?: string) => void;
}

const FEATURED_CARD_NUMBERS = [1, 7, 19, 32];

export function HomeLandingView({
  deck,
  theme,
  isExporting,
  exportProgress,
  onDownloadPdf,
  onNavigateToStudio,
  onNavigateToPrint,
  onNavigateToAtlas,
  onNavigateToRules,
}: HomeLandingViewProps) {
  const [selectedCardNum, setSelectedCardNum] = useState<number>(1);
  const [previewFace, setPreviewFace] = useState<'front' | 'back'>('front');
  const [coverImgFailed, setCoverImgFailed] = useState(false);

  const featuredCard =
    deck.find((c) => c.cardNumber === selectedCardNum) ?? deck[0];
  const classicGames = ALL_GAME_CATALOG.filter((g) => g.edition === 'classic');
  const botanicalGames = ALL_GAME_CATALOG.filter((g) => g.edition === 'botanical');

  const activeEdges =
    previewFace === 'back'
      ? mirrorHexEdgesForBack(featuredCard.edges)
      : featuredCard.edges;

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* 1. COVER-CONCEPT EDITORIAL HERO */}
      <section
        aria-label="Hexarium Tabletop Presentation"
        className="bg-[#FCFBF7] border border-[#D6D1C4] p-2 sm:p-3 shadow-xs"
      >
        <div className="border border-[#173B2B]/35 px-4 py-8 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left / Centerpiece Lockup */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="space-y-2.5">
                <p className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.2em] sm:tracking-[0.22em] text-stone-500">
                  {deck.length} Double-Sided Hex Cards · 12 Game Modes
                </p>
                <h1 className="font-serif text-[2.1rem] sm:text-5xl lg:text-[4rem] leading-[0.98] font-bold tracking-[0.08em] sm:tracking-[0.1em] text-[#173B2B]">
                  HEXARIUM
                </h1>
                <p className="text-base sm:text-lg text-stone-700 leading-relaxed max-w-xl mx-auto lg:mx-0">
                  {GAME_TAGLINE}
                </p>
              </div>

              {/* Signature Cover Diamond Rule */}
              <div className="flex items-center justify-center lg:justify-start gap-3 max-w-xs mx-auto lg:mx-0">
                <span className="h-px flex-1 bg-[#C4841D]/50" />
                <span className="h-2 w-2 rotate-45 border border-[#C4841D]/80" />
                <span className="h-px flex-1 bg-[#C4841D]/50" />
              </div>

              {/* Tabletop Box Specifications Strip */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-sm font-medium text-[#173B2B]">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#173B2B]" aria-hidden="true" />
                  1–6 Players
                </span>
                <span className="text-[#D6D1C4]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#173B2B]" aria-hidden="true" />
                  10–30 min
                </span>
                <span className="text-[#D6D1C4]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-[#173B2B]" aria-hidden="true" />
                  31 Curated Flora & 88 Tokens
                </span>
              </div>

              <p className="text-sm text-stone-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Built on the projective plane PG(2, 5), every pair of hexagonal cards shares an exact
                botanical link. Play classic real-time races and strategic tile-laying on the crisp
                white Bloom fronts—or flip to the antique parchment Foliage backs where every leaf
                prints directly behind its own flower for botanical field-identification challenges.
              </p>

              {/* Primary + Secondary Actions */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onDownloadPdf}
                  disabled={isExporting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#173B2B] rounded-lg hover:bg-[#1E4D38] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  {isExporting ? `Building PDF (${exportProgress}%)` : 'Download Print-and-Play PDF'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateToRules()}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-[#173B2B] border border-[#173B2B]/30 bg-white rounded-lg hover:bg-[#F5F1E7] transition-colors whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4" />
                  Read 12 Game Rules
                </button>
                <button
                  type="button"
                  onClick={onNavigateToPrint}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-stone-700 hover:text-[#173B2B] transition-colors whitespace-nowrap"
                >
                  <Printer className="h-4 w-4" />
                  Print Sheets
                </button>
              </div>

              <p className="font-serif text-sm text-stone-600 pt-1">
                A game by{' '}
                <span className="font-semibold text-[#173B2B]">{GAME_CREATOR_NAME}</span>
              </p>
            </div>

            {/* Right: Cover Medallion Illustration */}
            <div className="lg:col-span-5 flex items-center justify-center">
              {!coverImgFailed ? (
                <img
                  src={hexariumCoverArtUrl}
                  alt="Hexarium botanical hexagonal floral medallion illustration"
                  referrerPolicy="no-referrer"
                  onError={() => setCoverImgFailed(true)}
                  className="w-full max-w-[420px] h-auto object-contain mix-blend-multiply [mask-image:radial-gradient(closest-side,black_82%,transparent_100%)]"
                />
              ) : (
                <div className="w-full max-w-[420px] aspect-[4/3] border border-[#D6D1C4] bg-[#F5F1E7] flex flex-col items-center justify-center p-8 text-center">
                  <span className="font-serif text-3xl font-semibold text-[#173B2B]">Hexarium</span>
                  <span className="mt-2 text-sm text-stone-600">Botanical Tabletop Edition</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. TWO FACES OF EVERY PLANT — INTERACTIVE DOUBLE-SIDED CARD SHOWCASE */}
      <section aria-labelledby="double-sided-heading" className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D6D1C4] pb-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#9A6312]">
              Double-Sided Botanical Architecture
            </p>
            <h2
              id="double-sided-heading"
              className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#173B2B]"
            >
              Blooms on the Front, True Foliage on the Back
            </h2>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <button
              type="button"
              onClick={onNavigateToStudio}
              className="inline-flex items-center gap-1.5 font-medium text-[#173B2B] hover:underline whitespace-nowrap"
            >
              Inspect all {deck.length} cards
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNavigateToAtlas}
              className="inline-flex items-center gap-1.5 font-medium text-stone-700 hover:text-[#173B2B] hover:underline whitespace-nowrap"
            >
              31 Species Atlas
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Interactive Double-Sided Card Table */}
          <div className="lg:col-span-7 bg-[#FCFBF7] border border-[#D6D1C4] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-stone-500">Sample Card:</span>
                <div
                  className="inline-flex items-center p-0.5 bg-[#EDE5D4]/70 rounded-lg"
                  role="group"
                  aria-label="Choose a sample card to preview"
                >
                  {FEATURED_CARD_NUMBERS.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setSelectedCardNum(num)}
                      className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors ${
                        selectedCardNum === num
                          ? 'bg-white text-[#173B2B] font-semibold shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      #{String(num).padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreviewFace((f) => (f === 'front' ? 'back' : 'front'))}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-[#173B2B] border border-[#173B2B]/30 bg-white rounded-lg hover:bg-[#F5F1E7] transition-colors whitespace-nowrap"
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                {previewFace === 'front' ? 'Flip to Foliage Back' : 'Flip to Bloom Front'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              {/* Large Active Face */}
              <div className="sm:col-span-8 flex flex-col items-center justify-center rounded-lg bg-[#F4F0E6] p-5">
                <HexCardSvg
                  card={featuredCard}
                  theme={theme}
                  face={previewFace}
                  className="w-full max-w-[310px] h-auto drop-shadow-xs"
                />
                <p className="mt-3 font-mono text-[11px] text-stone-600">
                  Card #{String(featuredCard.cardNumber).padStart(2, '0')} ·{' '}
                  {previewFace === 'front'
                    ? 'Bloom Front (Ivory Ground)'
                    : 'Foliage Back (Mirrored Herbarium Parchment)'}
                </p>
              </div>

              {/* Opposite Face Quick-Flip Thumbnail + Species Key */}
              <div className="sm:col-span-4 space-y-4">
                <button
                  type="button"
                  onClick={() => setPreviewFace((f) => (f === 'front' ? 'back' : 'front'))}
                  className="w-full text-center rounded-lg border border-[#D6D1C4] bg-white p-3 hover:border-[#173B2B]/50 transition-colors"
                  aria-label={`Switch to ${previewFace === 'front' ? 'Foliage Back' : 'Bloom Front'}`}
                >
                  <HexCardSvg
                    card={featuredCard}
                    theme={theme}
                    face={previewFace === 'front' ? 'back' : 'front'}
                    className="w-full max-w-[132px] mx-auto h-auto"
                  />
                  <span className="mt-2 block text-[11px] font-medium text-[#173B2B]">
                    Click to flip ({previewFace === 'front' ? 'Foliage' : 'Bloom'})
                  </span>
                </button>

                <dl className="divide-y divide-[#E4DEC9] border-y border-[#E4DEC9] text-[11px]">
                  {HEX_EDGES_GEOMETRY.map((edge) => {
                    const sym = theme.symbols[activeEdges[edge.edgeIndex]];
                    return (
                      <div key={edge.edgeIndex} className="py-1 flex items-baseline justify-between gap-2">
                        <dt className="font-medium text-stone-800 truncate">{sym.name}</dt>
                        <dd className="font-serif italic text-stone-500 truncate">{sym.latinName}</dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            </div>
          </div>

          {/* Right: 3 Editorial Craft Pillars */}
          <div className="lg:col-span-5 divide-y divide-[#D6D1C4]">
            <div className="pb-6">
              <p className="font-mono text-xs text-[#9A6312]">01 · Exact Incidence Geometry</p>
              <h3 className="mt-1 font-serif text-xl font-semibold text-stone-900">
                Guaranteed Match on Any Two Cards
              </h3>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                Generated from the order-5 projective plane with 31 botanical specimens and 6 wedges
                per hexagon, expanded with 27 non-rotational twin rearrangements to a 57-card deck
                that deals evenly for 2 or 4 players.
              </p>
            </div>

            <div className="py-6">
              <p className="font-mono text-xs text-[#9A6312]">02 · Registered Back-to-Back Printing</p>
              <h3 className="mt-1 font-serif text-xl font-semibold text-stone-900">
                Every Leaf Sits Behind Its Own Flower
              </h3>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                Each Foliage back mirrors its Bloom front along the long-edge flip axis and rests on
                warm herbarium parchment so players distinguish faces instantly—allowing classic
                games to ignore backs while botanical modes bridge flowers to leaves.
              </p>
            </div>

            <div className="pt-6">
              <p className="font-mono text-xs text-[#9A6312]">03 · Quiet Binomial Typography</p>
              <h3 className="mt-1 font-serif text-xl font-semibold text-stone-900">
                Common &amp; Latin Names Along Every Wedge
              </h3>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                English common names line the left dashed edge and italic Latin binomials line the
                right—set small enough to keep real-time sprints pure, yet crisp enough to settle
                botanical challenges or study leaf silhouettes at the table.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. TWELVE GAME MODES — COVER-STYLE ARCHIVAL DIRECTORY */}
      <section aria-labelledby="modes-directory-heading" className="bg-[#FCFBF7] border border-[#D6D1C4] p-2 sm:p-3">
        <div className="border border-[#173B2B]/35 px-6 py-8 sm:px-10 sm:py-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D6D1C4] pb-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-stone-500">
                One Deck · Twelve Tabletop Experiences
              </p>
              <h2
                id="modes-directory-heading"
                className="mt-1.5 font-serif text-3xl font-semibold text-[#173B2B]"
              >
                Game Modes Directory
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToRules()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#173B2B] hover:underline whitespace-nowrap self-start md:self-auto"
            >
              Open rulebook
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-8">
            {/* Classic Bloom Modes (01–08) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D6D1C4] pb-2">
                <h3 className="font-serif text-lg font-semibold text-[#173B2B]">
                  Classic Bloom Modes (01–08)
                </h3>
                <span className="font-mono text-[11px] text-stone-500">
                  Play on Bloom fronts · Optional Foliage variants
                </span>
              </div>

              <div className="divide-y divide-[#E4DEC9]">
                {classicGames.map((game) => (
                  <button
                    key={game.number}
                    type="button"
                    onClick={() => onNavigateToRules(game.number)}
                    className="w-full py-2.5 flex flex-wrap items-center justify-between gap-3 text-left group hover:bg-[#F5F1E7]/80 px-2 -mx-2 rounded-md transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-semibold text-[#173B2B] mr-2.5">
                        {game.number}
                      </span>
                      <span className="font-serif text-[15px] font-semibold text-stone-900 group-hover:text-[#173B2B]">
                        {game.title}
                      </span>
                      <span className="hidden sm:inline text-xs text-stone-500 ml-2.5">
                        {game.pacing}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-3 font-mono text-xs text-stone-600 whitespace-nowrap shrink-0 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#173B2B]" aria-hidden="true" />
                        {game.players.replace(' Players', '')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#173B2B]" aria-hidden="true" />
                        {game.estimatedTime}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Botanical Foliage Modes (09–12) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D6D1C4] pb-2">
                <h3 className="font-serif text-lg font-semibold text-[#173B2B]">
                  Botanical Foliage Modes (09–12)
                </h3>
                <span className="font-mono text-[11px] text-stone-500">
                  Play across Bloom fronts &amp; parchment Foliage backs
                </span>
              </div>

              <div className="divide-y divide-[#E4DEC9]">
                {botanicalGames.map((game) => (
                  <button
                    key={game.number}
                    type="button"
                    onClick={() => onNavigateToRules(game.number)}
                    className="w-full py-2.5 flex flex-wrap items-center justify-between gap-3 text-left group hover:bg-[#F5F1E7]/80 px-2 -mx-2 rounded-md transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-semibold text-[#9A6312] mr-2.5">
                        {game.number}
                      </span>
                      <span className="font-serif text-[15px] font-semibold text-stone-900 group-hover:text-[#173B2B]">
                        {game.title}
                      </span>
                      <span className="hidden sm:inline text-xs text-stone-500 ml-2.5">
                        {game.pacing}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-3 font-mono text-xs text-stone-600 whitespace-nowrap shrink-0 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#173B2B]" aria-hidden="true" />
                        {game.players.replace(' Players', '')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#173B2B]" aria-hidden="true" />
                        {game.estimatedTime}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PRINT-AND-PLAY BOX CONTENTS & CLOSING CTA */}
      <section aria-labelledby="pnp-kit-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-t border-[#D6D1C4] pt-12">
        <div className="lg:col-span-7 space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-stone-500">
            Ready for A4 &amp; US Letter · Auto-Duplex &amp; Manual Feed
          </p>
          <h2 id="pnp-kit-heading" className="font-serif text-3xl font-semibold text-[#173B2B]">
            Print Your Own Archival Copy at Home
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed max-w-2xl">
            Every PDF bundle is pre-registered for clean double-sided printing on 250–300 gsm
            cardstock—complete with a standalone printer-orientation guide, a keepable botanical
            cover sheet, all {deck.length} front &amp; mirrored foliage back cards, 88 game tokens,
            and the {RULEBOOK_PAGE_COUNT}-page illustrated rulebook.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#173B2B] rounded-lg hover:bg-[#1E4D38] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              {isExporting ? `Exporting ${exportProgress}%` : 'Download Complete PDF'}
            </button>
            <button
              type="button"
              onClick={onNavigateToPrint}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 border border-stone-300 bg-white rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              Customize Paper Size &amp; Duplex Layout
            </button>
          </div>
        </div>

        <dl className="lg:col-span-5 grid grid-cols-2 gap-x-6 gap-y-5 bg-[#FCFBF7] border border-[#D6D1C4] p-6">
          <div>
            <dt className="font-mono text-xs text-stone-500">Hexagonal Deck</dt>
            <dd className="mt-1 font-serif text-2xl font-semibold text-[#173B2B] tabular-nums">
              {deck.length} Cards
            </dd>
            <p className="text-xs text-stone-500 mt-0.5">70 mm default (60–85 mm), double-sided</p>
          </div>
          <div>
            <dt className="font-mono text-xs text-stone-500">Botanical Specimens</dt>
            <dd className="mt-1 font-serif text-2xl font-semibold text-[#173B2B] tabular-nums">
              31 Pairs
            </dd>
            <p className="text-xs text-stone-500 mt-0.5">Distinct flowers + matching leaves</p>
          </div>
          <div>
            <dt className="font-mono text-xs text-stone-500">Tabletop Tokens</dt>
            <dd className="mt-1 font-serif text-2xl font-semibold text-[#173B2B] tabular-nums">
              88 Tokens
            </dd>
            <p className="text-xs text-stone-500 mt-0.5">Scoring, territory &amp; trophies</p>
          </div>
          <div>
            <dt className="font-mono text-xs text-stone-500">Illustrated Rules</dt>
            <dd className="mt-1 font-serif text-2xl font-semibold text-[#173B2B] tabular-nums">
              12 Game Modes
            </dd>
            <p className="text-xs text-stone-500 mt-0.5">Complete rules + vector diagrams</p>
          </div>
        </dl>
      </section>
    </div>
  );
}
