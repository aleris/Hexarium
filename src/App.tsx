import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { buildDeck } from './lib/deckMath';
import { DEFAULT_PRINT_CONFIG, type PrintConfig } from './lib/printLayout';
import { exportDeckToPdf, exportRulesToPdf } from './lib/pdfGenerator';
import { GAME_CREATOR_NAME } from './lib/rulesData';
import { THEMES, getThemeById, localizeThemePlantNames } from './themes';
import { HomeLandingView } from './components/HomeLandingView';
import { DeckStudioView } from './components/DeckStudioView';
import { PrintSheetsView } from './components/PrintSheetsView';
import { BotanicalAtlasView } from './components/BotanicalAtlasView';
import { RulesView } from './components/RulesView';

type AppTab = 'home' | 'studio' | 'print' | 'atlas' | 'rules';

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'home', label: 'Overview' },
  { id: 'studio', label: 'Deck Studio' },
  { id: 'print', label: 'Print Sheets' },
  { id: 'atlas', label: 'Botanical Atlas' },
  { id: 'rules', label: 'Rules & Modes' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [themeId] = useState<string>(THEMES[0].id);
  const [studioSymbolFilter, setStudioSymbolFilter] = useState<number | 'all'>('all');
  const [printConfig, setPrintConfig] = useState<PrintConfig>(DEFAULT_PRINT_CONFIG);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState('');
  const [lastExportFile, setLastExportFile] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const baseTheme = useMemo(() => getThemeById(themeId), [themeId]);
  const theme = useMemo(
    () => localizeThemePlantNames(baseTheme, printConfig.plantLanguage),
    [baseTheme, printConfig.plantLanguage],
  );
  const deck = useMemo(() => buildDeck('extended-57'), []);

  const handleNavigateToRules = (gameNumber?: string) => {
    setActiveTab('rules');
    if (gameNumber) {
      window.setTimeout(() => {
        const el = document.getElementById(`game-${gameNumber}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDownloadPdf = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError(null);
    setExportProgress(2);
    setExportStatus('Preparing double-sided hexagonal print sheets…');
    try {
      const filename = await exportDeckToPdf(deck, theme, printConfig, (pct, msg) => {
        setExportProgress(pct);
        setExportStatus(msg);
      });
      setLastExportFile(filename);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'PDF export failed. Please retry.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#1C1917] print:bg-white">
      {/* Top Bar Contract: Single Row, 3 Zones (Wordmark — 5 Nav Links — 1 Primary Action) */}
      <header className="border-b border-stone-200/90 bg-[#FAF8F4] print:hidden">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-serif text-xl font-semibold tracking-tight text-[#173B2B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173B2B] rounded-sm"
          >
            Hexarium
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'border-[#173B2B] text-stone-900'
                      : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Plant language switch + 1 primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center p-0.5 bg-stone-200/75 rounded-lg"
              role="group"
              aria-label="Plant name language"
            >
              {(
                [
                  { id: 'en', label: 'EN', title: 'English plant names' },
                  { id: 'ro', label: 'RO', title: 'Romanian plant names' },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  title={lang.title}
                  aria-pressed={printConfig.plantLanguage === lang.id}
                  onClick={() =>
                    setPrintConfig((prev) => ({ ...prev, plantLanguage: lang.id }))
                  }
                  className={`px-2 py-1 text-[11px] font-mono font-medium rounded-md transition-colors ${
                    printConfig.plantLanguage === lang.id
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#173B2B] rounded-lg hover:bg-[#1E4D38] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              {isExporting ? `Exporting ${exportProgress}%` : 'Download PDF'}
            </button>
          </div>
        </div>

        {/* Mobile single-line navigation strip (only below md, non-sticky) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-stone-200/80 px-3 py-1.5 flex items-center justify-between gap-2.5 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'border-[#173B2B] text-stone-900'
                    : 'border-transparent text-stone-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {exportError && (
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-4">
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 flex items-center justify-between gap-4"
          >
            <span>{exportError}</span>
            <button
              type="button"
              onClick={() => setExportError(null)}
              className="text-xs font-medium underline whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeTab === 'home' && (
          <HomeLandingView
            deck={deck}
            theme={theme}
            isExporting={isExporting}
            exportProgress={exportProgress}
            onDownloadPdf={handleDownloadPdf}
            onNavigateToStudio={() => setActiveTab('studio')}
            onNavigateToPrint={() => setActiveTab('print')}
            onNavigateToAtlas={() => setActiveTab('atlas')}
            onNavigateToRules={handleNavigateToRules}
          />
        )}

        {activeTab === 'studio' && (
          <DeckStudioView
            deck={deck}
            theme={theme}
            symbolFilter={studioSymbolFilter}
            forgivingBackBleed={printConfig.forgivingBackBleed}
            showWedgeDividers={printConfig.showWedgeDividers}
            onChangeSymbolFilter={setStudioSymbolFilter}
            onNavigateToPrint={() => setActiveTab('print')}
          />
        )}

        {activeTab === 'print' && (
          <PrintSheetsView
            deck={deck}
            theme={theme}
            config={printConfig}
            onChangeConfig={setPrintConfig}
            onDownloadPdf={handleDownloadPdf}
            isExporting={isExporting}
            exportProgress={exportProgress}
            exportStatus={exportStatus}
            lastExportFile={lastExportFile}
          />
        )}

        {activeTab === 'atlas' && (
          <BotanicalAtlasView
            deck={deck}
            theme={theme}
            onFilterSymbolInStudio={(symbolId) => {
              setStudioSymbolFilter(symbolId);
              setActiveTab('studio');
            }}
          />
        )}

        {activeTab === 'rules' && (
          <RulesView
            deck={deck}
            theme={theme}
            paperSize={printConfig.paperSize}
            onChangePaperSize={(paperSize) =>
              setPrintConfig((prev) => ({ ...prev, paperSize }))
            }
            onDownloadRulesPdf={() =>
              exportRulesToPdf(deck.length, theme.name, printConfig.paperSize)
            }
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-200/90 bg-[#FAF8F4] mt-12 print:hidden">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <p>
            Hexarium · A game by {GAME_CREATOR_NAME} · Projective Plane PG(2, 5) · Double-Sided Botanical Deck
          </p>
          <p>Active Theme: {theme.name}</p>
        </div>
      </footer>
    </div>
  );
}
