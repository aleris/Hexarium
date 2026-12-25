import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Check } from 'lucide-react';
import { getFlatTopHexVertices, type HexCard } from '../lib/deckMath';
import {
  CARD_SIZE_OPTIONS_MM,
  PAPER_SPECS,
  buildSheetPlan,
  mapFrontPointToBack,
  type BackFlipMode,
  type PaperSizeId,
  type PdfPageDescriptor,
  type PrintConfig,
  type PrintLayoutMode,
} from '../lib/printLayout';
import { RULEBOOK_PAGE_COUNT } from '../lib/rulesData';
import type { CardTheme, PlantNameLanguage } from '../themes';
import {
  CoverSheetPreview,
  DuplexBlankSheetPreview,
  PrintGuideSheetPreview,
} from './CoverSheetPreview';
import { HexCardGroup } from './HexCardSvg';
import { RulebookSheetPreview } from './RulebookSheetPreview';
import { TokenSheetSvg } from './TokenSheetSvg';

interface PrintSheetsViewProps {
  deck: HexCard[];
  theme: CardTheme;
  config: PrintConfig;
  onChangeConfig: (next: PrintConfig) => void;
  onDownloadPdf: () => Promise<void>;
  isExporting: boolean;
  exportProgress: number;
  exportStatus: string;
  lastExportFile: string | null;
}

export function PrintSheetsView({
  deck,
  theme,
  config,
  onChangeConfig,
  onDownloadPdf,
  isExporting,
  exportProgress,
  exportStatus,
  lastExportFile,
}: PrintSheetsViewProps) {
  const [previewPageIndex, setPreviewPageIndex] = useState(0);

  const plan = useMemo(() => buildSheetPlan(deck.length, config), [deck.length, config]);
  const totalInteractivePages = plan.pages.length;
  const clampedPage = Math.min(previewPageIndex, Math.max(0, totalInteractivePages - 1));
  const currentPage: PdfPageDescriptor | undefined = plan.pages[clampedPage];

  // Quick-jump section indices from the canonical plan.pages list (Cover, Cards, Tokens, Rules)
  const guideStartIndex = plan.pages.findIndex((p) => p.kind === 'print-guide');
  const coverStartIndex = plan.pages.findIndex((p) => p.kind === 'cover');
  const frontSectionIndex = coverStartIndex >= 0 ? coverStartIndex : guideStartIndex;
  const cardsStartIndex = plan.pages.findIndex((p) => p.kind === 'card-front');
  const tokensStartIndex = plan.pages.findIndex((p) => p.kind === 'tokens-front');
  const rulesStartIndex = plan.pages.findIndex((p) => p.kind === 'rules');

  const pageCards = useMemo(() => {
    if (!currentPage || (currentPage.kind !== 'card-front' && currentPage.kind !== 'card-back')) {
      return [];
    }
    return deck.slice(currentPage.cardStartIndex, currentPage.cardStartIndex + currentPage.cardCount);
  }, [deck, currentPage]);

  const update = <K extends keyof PrintConfig>(key: K, value: PrintConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-mono text-stone-500">
            Print-and-Play PDF Export · 100% True-Scale Millimeter Layout
          </p>
          <h1 className="mt-1.5 text-3xl lg:text-4xl font-semibold text-stone-900">
            Printable Hexagonal Card Sheets
          </h1>
          <p className="mt-2 text-sm text-stone-600 max-w-2xl">
            Configure your paper format, duplex ordering, card size, and cutting geometry. Every
            sheet renders high-resolution botanical cards and double-sided tokens with vector cut
            outlines ready for home card stock or a print shop.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={isExporting}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#173B2B] rounded-lg hover:bg-[#1E4D38] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          {isExporting
            ? `Generating PDF (${exportProgress}%)`
            : `Download Printable PDF (${plan.totalPages} pages)`}
        </button>
      </div>

      {isExporting && (
        <div
          className="rounded-lg border border-stone-200 bg-white px-5 py-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between text-xs font-medium text-stone-700 mb-2">
            <span>{exportStatus}</span>
            <span className="font-mono tabular-nums">{exportProgress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full bg-[#173B2B] transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${Math.max(0.04, exportProgress / 100)})` }}
            />
          </div>
        </div>
      )}

      {!isExporting && lastExportFile && (
        <div
          className="flex items-center gap-2.5 rounded-lg border border-emerald-900/20 bg-emerald-950/[0.04] px-4 py-3 text-sm text-[#173B2B]"
          role="status"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>
            Exported <strong className="font-mono text-xs">{lastExportFile}</strong> ({plan.totalPages}{' '}
            pages, {deck.length} hexagonal cards at {config.cardDiameterMm} mm).
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Print Configurator */}
        <aside className="lg:col-span-4 rounded-xl border border-stone-200 bg-white p-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-stone-900">Sheet Configuration</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Changes update the live millimeter preview, cover instructions, and PDF.
            </p>
          </div>

          {/* Double-Sided Print Mode */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-stone-700">Double-Sided Print Mode</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 rounded-lg">
              {(
                [
                  {
                    id: 'manual-short',
                    label: 'Manual Flip',
                    duplex: false,
                    flip: 'short-edge' as BackFlipMode,
                  },
                  {
                    id: 'manual-long',
                    label: 'Manual Upright',
                    duplex: false,
                    flip: 'long-edge' as BackFlipMode,
                  },
                  {
                    id: 'auto-duplex',
                    label: 'Auto Duplex',
                    duplex: true,
                    flip: 'long-edge' as BackFlipMode,
                  },
                ] as const
              ).map((opt) => {
                const isActive =
                  config.interleaveBacksForDuplex === opt.duplex &&
                  (opt.duplex || config.backFlipMode === opt.flip);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onChangeConfig({
                        ...config,
                        interleaveBacksForDuplex: opt.duplex,
                        backFlipMode: opt.flip,
                      });
                      setPreviewPageIndex(0);
                    }}
                    className={`px-2 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-stone-500">
              {config.interleaveBacksForDuplex
                ? 'Inserts each mirrored Foliage back sheet directly after its Bloom front sheet—ready for automatic duplex (Flip on Long Edge).'
                : config.backFlipMode === 'short-edge'
                  ? `Default for non-duplex printers: place printed sheets back in the exact same position—all ${plan.cardPages} card back sheets and token backs are pre-flipped 180° for underside printing.`
                  : `Groups all ${plan.cardPages} Bloom front sheets followed by ${plan.cardPages} upright long-edge mirrored Foliage backs for manual reloading.`}
            </p>
          </div>

          {/* Paper Format */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-stone-700">Paper Format</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-lg">
              {(['a4', 'letter'] as PaperSizeId[]).map((paperId) => (
                <button
                  key={paperId}
                  type="button"
                  onClick={() => {
                    update('paperSize', paperId);
                    setPreviewPageIndex(0);
                  }}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    config.paperSize === paperId
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {paperId === 'a4' ? 'A4 (210×297)' : 'US Letter'}
                </button>
              ))}
            </div>
          </div>

          {/* Plant Name Language */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-stone-700">Plant Names on Cards</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-lg">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'ro', label: 'Română' },
                ] as Array<{ id: PlantNameLanguage; label: string }>
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => update('plantLanguage', lang.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    config.plantLanguage === lang.id
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-stone-500">
              {config.plantLanguage === 'ro'
                ? 'Displays Romanian common names along the left wedge edge and Latin binomials on the right.'
                : 'Displays English common names along the left wedge edge and Latin binomials on the right.'}
            </p>
          </div>

          {/* Card Size */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-stone-700">
              Hexagon Diameter (Corner-to-Corner)
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 rounded-lg">
              {CARD_SIZE_OPTIONS_MM.map((mm) => (
                <button
                  key={mm}
                  type="button"
                  onClick={() => {
                    update('cardDiameterMm', mm);
                    setPreviewPageIndex(0);
                  }}
                  className={`px-2.5 py-2 text-xs font-medium font-mono rounded-md transition-colors whitespace-nowrap ${
                    config.cardDiameterMm === mm
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {mm} mm
                </button>
              ))}
            </div>
            <p className="text-xs text-stone-500">
              Fits <span className="font-mono text-stone-700">{plan.cardsPerPage}</span> hex tiles per{' '}
              {config.paperSize === 'a4' ? 'A4' : 'US Letter'} sheet (
              <span className="font-mono text-stone-700">{plan.cardPages}</span> front sheets for all{' '}
              {deck.length} cards).
            </p>
          </div>

          {/* Cut Layout Mode */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-stone-700">Cutting Geometry</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-lg">
              {(
                [
                  { id: 'spaced', label: 'Spaced Gutters' },
                  { id: 'honeycomb', label: 'Honeycomb Tight' },
                ] as Array<{ id: PrintLayoutMode; label: string }>
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    update('layoutMode', mode.id);
                    setPreviewPageIndex(0);
                  }}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    config.layoutMode === mode.id
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-stone-500">
              {config.layoutMode === 'spaced'
                ? '3 mm safety margin around each card for effortless scissor cutting.'
                : 'Interlocking shared seams maximize sheet yield for straight-edge craft knives.'}
            </p>
          </div>

          {/* Print Options */}
          <div className="space-y-3 border-t border-stone-200 pt-5">
            <span className="block text-xs font-medium text-stone-700">Pages & Print Marks</span>
            {[
              {
                key: 'includePrintGuide' as const,
                label: 'Include printing & assembly guide (Page 1)',
                disabled: false,
              },
              {
                key: 'includeCoverPage' as const,
                label: 'Include keepable cover page',
                disabled: false,
              },
              {
                key: 'showWedgeDividers' as const,
                label: 'Show 1/6 wedge divider lines',
                disabled: false,
              },
              {
                key: 'showCutMarks' as const,
                label: 'Include outer corner cut ticks',
                disabled: false,
              },
              {
                key: 'includeCardBacks' as const,
                label: config.interleaveBacksForDuplex
                  ? `Include foliage backs after each sheet (${plan.cardPages})`
                  : `Include matching foliage card backs (${plan.cardPages} sheets)`,
                disabled: false,
              },
              {
                key: 'includeTokensSheet' as const,
                label: 'Include game tokens sheet (88 tokens)',
                disabled: false,
              },
              {
                key: 'includeTokenBacks' as const,
                label: 'Include mirrored token backs (matches front)',
                disabled: !config.includeTokensSheet,
              },
              {
                key: 'includeRulesPage' as const,
                label: `Include ${RULEBOOK_PAGE_COUNT}-page printable rulebook`,
                disabled: false,
              },
            ].map((item) => (
              <label
                key={item.key}
                className={`flex items-center justify-between gap-3 text-sm ${
                  item.disabled
                    ? 'text-stone-400 cursor-not-allowed'
                    : 'text-stone-700 cursor-pointer'
                }`}
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.disabled ? false : config[item.key]}
                  disabled={item.disabled}
                  onChange={(e) => update(item.key, e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 accent-[#173B2B] disabled:opacity-40"
                />
              </label>
            ))}
          </div>

          {/* Summary Table */}
          <dl className="divide-y divide-stone-100 border-t border-stone-200 pt-4 text-xs">
            <div className="flex justify-between py-1.5">
              <dt className="text-stone-500">Paper Dimensions</dt>
              <dd className="font-mono text-stone-900 tabular-nums">
                {PAPER_SPECS[config.paperSize].label}
              </dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-stone-500">Cards per Sheet</dt>
              <dd className="font-mono text-stone-900 tabular-nums">{plan.cardsPerPage}</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-stone-500">Front / Back Card Sheets</dt>
              <dd className="font-mono text-stone-900 tabular-nums">
                {plan.cardPages} / {plan.backPages}
              </dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-stone-500">Token Sheets (Front / Back)</dt>
              <dd className="font-mono text-stone-900 tabular-nums">
                {config.includeTokensSheet ? (config.includeTokenBacks ? '1 / 1' : '1 / 0') : '0 / 0'}
              </dd>
            </div>
            <div className="flex justify-between py-1.5 font-medium">
              <dt className="text-stone-900">Total PDF Pages</dt>
              <dd className="font-mono text-[#173B2B] tabular-nums">{plan.totalPages}</dd>
            </div>
          </dl>
        </aside>

        {/* Right Live Millimeter Sheet Preview */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-xl border border-stone-200 bg-white px-5 py-3 space-y-2.5">
            {/* Row 1: Single-line page title & context (fixed height so Row 2 never shifts) */}
            <div className="text-sm text-stone-700 truncate min-h-[20px]">
              {currentPage?.kind === 'print-guide' ? (
                <>
                  <span className="font-medium text-stone-900">Printing & Assembly Guide</span>
                  <span className="mx-2 text-stone-300">·</span>
                  <span className="font-mono text-xs text-stone-500">
                    {config.interleaveBacksForDuplex
                      ? 'Auto-Duplex Order, Cutting & Token Reference'
                      : config.backFlipMode === 'short-edge'
                        ? 'Same-Position Manual Reload (180° Flipped Backs)'
                        : 'Manual Print Order, Cutting & Token Reference'}
                  </span>
                </>
              ) : currentPage?.kind === 'cover' ? (
                <>
                  <span className="font-medium text-stone-900">Cover Page</span>
                  <span className="mx-2 text-stone-300">·</span>
                  <span className="font-mono text-xs text-stone-500">
                    Keepable Title Page &amp; 12-Game Directory
                  </span>
                </>
              ) : currentPage?.kind === 'duplex-blank' ? (
                <span className="font-medium text-stone-900">
                  {currentPage.variant === 'cover-back'
                    ? 'Cover Page Back (Blank Bordered)'
                    : 'Blank Duplex Alignment Page'}
                </span>
              ) : currentPage?.kind === 'card-back' ? (
                <>
                  <span className="font-medium text-stone-900">
                    Card Backs — Sheet {currentPage.sheetIndex + 1} of {plan.cardPages}
                  </span>
                  <span className="mx-2 text-stone-300">·</span>
                  <span className="font-mono text-xs text-stone-500 tabular-nums">
                    Cards #{String(pageCards[0]?.cardNumber ?? 1).padStart(2, '0')}–#
                    {String(pageCards[pageCards.length - 1]?.cardNumber ?? 1).padStart(2, '0')} (
                    {config.backFlipMode === 'short-edge' ? '180° Flipped Foliage' : 'Mirrored Foliage'})
                  </span>
                </>
              ) : currentPage?.kind === 'tokens-front' ? (
                <>
                  <span className="font-medium text-stone-900">Game Tokens — Front Sheet</span>
                  <span className="mx-2 text-stone-300">·</span>
                  <span className="font-mono text-xs text-stone-500">
                    48 Player · 36 Score · 4 Markers
                  </span>
                </>
              ) : currentPage?.kind === 'tokens-back' ? (
                <>
                  <span className="font-medium text-stone-900">Game Tokens — Back Sheet</span>
                  <span className="mx-2 text-stone-300">·</span>
                  <span className="font-mono text-xs text-stone-500">
                    {config.backFlipMode === 'short-edge'
                      ? '180° Flipped · Matches Front · 88 Hex Tokens'
                      : 'Matches Front · 88 Hex Tokens'}
                  </span>
                </>
              ) : currentPage?.kind === 'rules' ? (
                <>
                  <span className="font-medium text-stone-900">
                    Rulebook — Page {currentPage.rulePage} of {RULEBOOK_PAGE_COUNT}
                  </span>
                  <span className="mx-2 text-stone-300">·</span>
                  <span className="font-mono text-xs text-stone-500">
                    {currentPage.rulePage === 1
                      ? 'Real-Time Hex Race · Tactical Multi-Link'
                      : currentPage.rulePage === 2
                        ? 'Honeycomb Territory · Twin Blossom Chain'
                        : currentPage.rulePage === 3
                          ? 'Garden Architect · Hive Sabotage'
                          : currentPage.rulePage === 4
                            ? 'Autumn Containment · Silent Pollination'
                            : currentPage.rulePage === 5
                              ? 'Herbarium Match · Canopy & Understory'
                              : 'Field Botanist’s Sprint · Seasonal Harvest'}
                  </span>
                </>
              ) : currentPage?.kind === 'card-front' ? (
                <>
                  <span className="font-medium text-stone-900">
                    Card Sheet {currentPage.sheetIndex + 1} of {plan.cardPages}
                  </span>
                  <span className="mx-2 text-stone-300">·</span>
                  <span className="font-mono text-xs text-stone-500 tabular-nums">
                    Cards #{String(pageCards[0]?.cardNumber ?? 1).padStart(2, '0')}–#
                    {String(pageCards[pageCards.length - 1]?.cardNumber ?? 1).padStart(2, '0')}
                  </span>
                </>
              ) : null}
            </div>

            {/* Row 2: Dedicated section navigator + end-aligned fixed-position pager */}
            <div className="flex items-center justify-between gap-3 border-t border-stone-100 pt-2.5">
              <div
                className="inline-flex items-center p-0.5 bg-stone-100 rounded-lg overflow-x-auto"
                role="group"
                aria-label="Jump to sheet section"
              >
                {frontSectionIndex >= 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewPageIndex(frontSectionIndex)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      currentPage?.kind === 'print-guide' ||
                      currentPage?.kind === 'cover' ||
                      currentPage?.kind === 'duplex-blank'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Cover
                  </button>
                )}
                {cardsStartIndex >= 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewPageIndex(cardsStartIndex)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      currentPage?.kind === 'card-front' || currentPage?.kind === 'card-back'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Cards
                  </button>
                )}
                {tokensStartIndex >= 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewPageIndex(tokensStartIndex)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      currentPage?.kind === 'tokens-front' || currentPage?.kind === 'tokens-back'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Tokens
                  </button>
                )}
                {rulesStartIndex >= 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewPageIndex(rulesStartIndex)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      currentPage?.kind === 'rules'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Rules
                  </button>
                )}
              </div>

              <div className="ml-auto flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewPageIndex((p) => Math.max(0, p - 1))}
                  disabled={clampedPage === 0}
                  aria-label="Previous sheet page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50 disabled:opacity-40 transition-colors shrink-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-mono text-xs text-stone-600 w-14 text-center tabular-nums select-none">
                  {clampedPage + 1} / {totalInteractivePages}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewPageIndex((p) => Math.min(totalInteractivePages - 1, p + 1))
                  }
                  disabled={clampedPage >= totalInteractivePages - 1}
                  aria-label="Next sheet page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50 disabled:opacity-40 transition-colors shrink-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Exact-proportion millimeter sheet canvas */}
          <div className="flex justify-center rounded-xl border border-stone-200 bg-[#EAE6DC] p-6 sm:p-8">
            <div className="w-full max-w-[620px] bg-white shadow-md border border-stone-300/80">
              {currentPage?.kind === 'print-guide' ? (
                <PrintGuideSheetPreview plan={plan} config={config} deckCount={deck.length} />
              ) : currentPage?.kind === 'cover' ? (
                <CoverSheetPreview plan={plan} config={config} deckCount={deck.length} />
              ) : currentPage?.kind === 'duplex-blank' ? (
                <DuplexBlankSheetPreview plan={plan} variant={currentPage.variant} />
              ) : currentPage?.kind === 'rules' ? (
                <RulebookSheetPreview
                  page={currentPage.rulePage}
                  deckCount={deck.length}
                  paperSize={config.paperSize}
                />
              ) : currentPage?.kind === 'tokens-front' ? (
                <TokenSheetSvg
                  paper={plan.paper}
                  marginMm={plan.marginMm}
                  showCutMarks={config.showCutMarks}
                  side="front"
                />
              ) : currentPage?.kind === 'tokens-back' ? (
                <TokenSheetSvg
                  paper={plan.paper}
                  marginMm={plan.marginMm}
                  showCutMarks={config.showCutMarks}
                  side="back"
                  backFlipMode={config.backFlipMode}
                />
              ) : currentPage?.kind === 'card-back' || currentPage?.kind === 'card-front' ? (
                <svg
                  viewBox={`0 0 ${plan.paper.widthMm} ${plan.paper.heightMm}`}
                  className="w-full h-auto block"
                  data-testid="print-sheet-preview"
                  role="img"
                  aria-label={
                    currentPage.kind === 'card-back'
                      ? `Card backs sheet ${currentPage.sheetIndex + 1} of ${plan.cardPages}`
                      : `Card sheet ${currentPage.sheetIndex + 1} of ${plan.cardPages}`
                  }
                >
                  {/* Printable page header */}
                  <text
                    x={plan.marginMm}
                    y={7.2}
                    fontSize="2.7"
                    fill="#78716C"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {currentPage.kind === 'card-back'
                      ? config.backFlipMode === 'short-edge'
                        ? `Hexarium · Card Backs Sheet ${currentPage.sheetIndex + 1} of ${plan.cardPages} (180° Flipped) · ${config.cardDiameterMm} mm`
                        : `Hexarium · Card Backs Sheet ${currentPage.sheetIndex + 1} of ${plan.cardPages} · ${config.cardDiameterMm} mm`
                      : `Hexarium · Card Sheet ${currentPage.sheetIndex + 1} of ${plan.cardPages} · ${config.cardDiameterMm} mm`}
                  </text>

                  {/* Margin boundary guide */}
                  <rect
                    x={plan.marginMm}
                    y={plan.marginMm}
                    width={plan.paper.widthMm - 2 * plan.marginMm}
                    height={plan.paper.heightMm - 2 * plan.marginMm}
                    fill="none"
                    stroke="#E7E5E4"
                    strokeWidth="0.25"
                    strokeDasharray="1.5 1.5"
                  />

                  {pageCards.map((card, idx) => {
                    const slot = plan.slotsPerPage[idx];
                    if (!slot) return null;
                    const isBack = currentPage.kind === 'card-back';
                    const mapped = isBack
                      ? mapFrontPointToBack(slot.cx, slot.cy, plan.paper, config.backFlipMode)
                      : { cx: slot.cx, cy: slot.cy, rotate180: false };
                    const { cx, cy, rotate180 } = mapped;
                    const scale = slot.radius / 100;
                    const verts = getFlatTopHexVertices(slot.radius, cx, cy);
                    return (
                      <g key={`${isBack ? 'back' : 'front'}-${card.cardNumber}`}>
                        <g
                          transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale.toFixed(4)})`}
                        >
                          <HexCardGroup
                            card={card}
                            theme={theme}
                            face={isBack ? 'back' : 'front'}
                            rotationSteps={rotate180 ? 3 : 0}
                            showWedgeDividers={config.showWedgeDividers}
                            showCutBorder={true}
                          />
                        </g>

                        {/* Corner cut ticks */}
                        {config.showCutMarks &&
                          verts.map((v, vi) => {
                            const dx = v.x - cx;
                            const dy = v.y - cy;
                            const len = Math.hypot(dx, dy) || 1;
                            const ux = dx / len;
                            const uy = dy / len;
                            return (
                              <line
                                key={vi}
                                x1={v.x + ux * 0.6}
                                y1={v.y + uy * 0.6}
                                x2={v.x + ux * 2.2}
                                y2={v.y + uy * 2.2}
                                stroke="#A8A29E"
                                strokeWidth="0.2"
                              />
                            );
                          })}
                      </g>
                    );
                  })}
                </svg>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
