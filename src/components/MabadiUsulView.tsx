import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Download,
  GitBranch,
  Layers,
  ListFilter,
  Loader2,
  Moon,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { MABADI_CHAPTERS } from '../data/mabadiChapters';
import {
  analyzeMabadiPassage,
  loadMabadiAnalyses,
  saveMabadiAnalyses,
} from '../services/mabadiService';
import { ReadAloudButton, ReadAloudSettingsBar } from './ReadAloudControls';
import { useReadAloud } from '../hooks/useReadAloud';
import { matchesSearch } from '../utils/arabicSearch';
import type {
  MabadiAnalysis,
  MabadiChapter,
  MabadiWordItem,
  ReviewCard,
} from '../types/quran';

interface MabadiUsulViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  reviewCards: ReviewCard[];
  onAddWordToReview: (item: {
    id: string;
    arabic: string;
    transliteration: string;
    english: string;
    urdu: string;
    location: string;
    audioUrl: string | null;
  }) => void;
}

const MAX_CHARS = 2500;

export const MabadiUsulView: React.FC<MabadiUsulViewProps> = ({
  isDark,
  onToggleTheme,
  reviewCards,
  onAddWordToReview,
}) => {
  const [selectedChapterId, setSelectedChapterId] = useState<string>('ch-01');
  const [chapterSearch, setChapterSearch] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [analysesByChapter, setAnalysesByChapter] = useState<Record<string, MabadiAnalysis[]>>(() =>
    loadMabadiAnalyses(),
  );
  const [draftText, setDraftText] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Nahvi Tarkeeb & Sarfi Tahqeeq toggles alongside Day/Night mode
  const [showNahvi, setShowNahvi] = useState(false);
  const [showSarfi, setShowSarfi] = useState(false);
  const readAloud = useReadAloud();

  // Selected word for quick-save bottom bar
  const [selectedWord, setSelectedWord] = useState<{
    word: MabadiWordItem;
    analysisId: string;
    chapterOrder: string;
  } | null>(null);

  const reviewIds = useMemo(() => new Set(reviewCards.map((c) => c.id)), [reviewCards]);

  const currentChapter: MabadiChapter = useMemo(
    () => MABADI_CHAPTERS.find((c) => c.id === selectedChapterId) || MABADI_CHAPTERS[0],
    [selectedChapterId],
  );

  const filteredChapters = useMemo(() => {
    if (!chapterSearch.trim()) return MABADI_CHAPTERS;
    return MABADI_CHAPTERS.filter((c) =>
      matchesSearch(chapterSearch, [
        c.order,
        c.titleArabic,
        c.titleUrdu,
        c.sectionUrdu,
        c.descriptionUrdu,
        c.sampleArabic,
      ]),
    );
  }, [chapterSearch]);

  const chapterAnalyses = useMemo(
    () => analysesByChapter[currentChapter.id] || [],
    [analysesByChapter, currentChapter.id],
  );

  const handleSelectChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    setMobileDrawerOpen(false);
    setApiError(null);
    setValidationError(null);
    setSelectedWord(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyze = async (textOverride?: string) => {
    const input = (textOverride ?? draftText).trim();
    if (!input) {
      setValidationError('براہِ کرم تجزیے کے لیے عربی عبارت درج کریں۔');
      return;
    }
    if (input.length > MAX_CHARS) {
      setValidationError(`عبارت ${MAX_CHARS} حروف سے زیادہ ہے۔ براہِ کرم مختصر اقتباس درج کریں۔`);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setLoading(true);
    try {
      const result = await analyzeMabadiPassage(currentChapter, input);
      setAnalysesByChapter((prev) => {
        const existing = prev[currentChapter.id] || [];
        const updated = {
          ...prev,
          [currentChapter.id]: [result, ...existing],
        };
        saveMabadiAnalyses(updated);
        return updated;
      });
      if (!textOverride) {
        setDraftText('');
      }
    } catch (err: unknown) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'عبارت کی تحقیق میں خرابی پیش آئی۔ براہِ کرم دوبارہ کوشش کریں۔',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAnalysis = (analysisId: string) => {
    setAnalysesByChapter((prev) => {
      const list = (prev[currentChapter.id] || []).filter((a) => a.id !== analysisId);
      const updated = { ...prev, [currentChapter.id]: list };
      saveMabadiAnalyses(updated);
      return updated;
    });
    if (selectedWord?.analysisId === analysisId) {
      setSelectedWord(null);
    }
  };

  const handleExportCsv = () => {
    if (chapterAnalyses.length === 0) return;
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ['باب', 'لفظ', 'اردو معنی', 'قسمِ کلمہ'].join(','),
    ];
    for (const analysis of chapterAnalyses) {
      for (const w of analysis.words) {
        rows.push(
          [
            esc(currentChapter.titleUrdu),
            esc(w.arabic),
            esc(w.urduMeaning),
            esc(w.wordClassUrdu),
          ].join(','),
        );
      }
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mabadi-al-usul-${currentChapter.order}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getWordCardId = (analysisId: string, arabic: string) =>
    `mabadi:${analysisId}:${arabic}`;

  const chapterListContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-stone-200/90 px-4 py-3.5 dark:border-emerald-900/60">
        <div>
          <h2 className="font-urdu text-base font-bold text-stone-900 dark:text-stone-100">
            مبادئ الأصول — فہرستِ ابواب
          </h2>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Mufti Saeed Ahmad Palanpuri
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="Close chapter list"
          className="lg:hidden rounded-md p-1.5 text-stone-500 hover:bg-stone-200/60 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-emerald-900/40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-stone-200/70 p-3 dark:border-emerald-900/50">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={chapterSearch}
            onChange={(e) => setChapterSearch(e.target.value)}
            placeholder="Search chapter / باب تلاش کریں"
            aria-label="Search Mabadi al-Usul chapters"
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="scholar-scroll flex-1 overflow-y-auto px-2 py-2">
        {filteredChapters.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-stone-500 dark:text-stone-400">
            کوئی باب نہیں ملا۔
          </p>
        ) : (
          <ul className="space-y-0.5">
            {filteredChapters.map((chapter) => {
              const active = chapter.id === currentChapter.id;
              const savedCount = (analysesByChapter[chapter.id] || []).length;
              return (
                <li key={chapter.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectChapter(chapter.id)}
                    className={`flex w-full items-start justify-between gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-emerald-900 text-white dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'text-stone-700 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-emerald-900/35'
                    }`}
                  >
                    <span
                      className={`font-mono-tabular mt-0.5 text-[11px] w-5 shrink-0 ${
                        active
                          ? 'text-emerald-200 dark:text-emerald-300'
                          : 'text-stone-400 dark:text-stone-500'
                      }`}
                    >
                      {chapter.order}
                    </span>
                    <div className="min-w-0 flex-1 text-right" dir="rtl">
                      <div
                        className={`font-arabic text-base leading-snug ${
                          active ? 'text-white dark:text-emerald-100' : 'text-stone-900 dark:text-stone-100'
                        }`}
                      >
                        {chapter.titleArabic}
                      </div>
                      <div
                        className={`font-urdu mt-0.5 text-xs ${
                          active
                            ? 'text-emerald-100/90 dark:text-emerald-300/85'
                            : 'text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        {chapter.titleUrdu}
                      </div>
                      {savedCount > 0 && (
                        <div
                          className={`mt-0.5 font-mono-tabular text-[10px] ${
                            active ? 'text-emerald-200' : 'text-emerald-800 dark:text-emerald-400'
                          }`}
                        >
                          {savedCount} {savedCount === 1 ? 'saved note' : 'saved notes'}
                        </div>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-[1440px]">
      {/* Desktop Docked Sidebar */}
      <aside className="no-print hidden lg:block w-80 shrink-0 border-r border-stone-200/90 bg-[#F4F2EC]/70 dark:border-emerald-900/60 dark:bg-[#0D1E17]">
        <div className="sticky top-[112px] h-[calc(100vh-7rem)]">{chapterListContent}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-80 max-w-[88vw] bg-[#FAF9F6] shadow-xl dark:bg-[#0B1913]">
            {chapterListContent}
          </aside>
        </div>
      )}

      {/* Main Content Stage */}
      <div className="flex-1 min-w-0">
        {/* Workspace Toolbar */}
        <div className="no-print border-b border-stone-200/90 bg-white/80 px-4 py-3 dark:border-emerald-900/60 dark:bg-[#10221A]/80 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
              >
                <ListFilter className="h-3.5 w-3.5" />
                <span>Chapters ({currentChapter.order})</span>
              </button>

              <span className="text-xs text-stone-500 dark:text-stone-400">
                <span className="font-mono-tabular">باب {currentChapter.order}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-urdu">{currentChapter.sectionUrdu}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>Urdu Analysis</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={chapterAnalyses.length === 0}
                title="Download chapter vocabulary as CSV"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                title="Print study sheet"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>

              {/* Nahvi Tarkeeb, Sarfi Tahqeeq & Day/Night Mode Group */}
              <div className="flex items-center gap-1.5 border-l border-stone-200 pl-2 dark:border-emerald-900/70">
                <button
                  type="button"
                  onClick={() => setShowNahvi((v) => !v)}
                  aria-pressed={showNahvi}
                  title="نحوی ترکیب دکھائیں یا چھپائیں"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    showNahvi
                      ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200'
                  }`}
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>نحوی ترکیب</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSarfi((v) => !v)}
                  aria-pressed={showSarfi}
                  title="صرفی تحقیق دکھائیں یا چھپائیں"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    showSarfi
                      ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>صرفی تحقیق</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                  title={isDark ? 'Day Mode' : 'Night Mode'}
                  className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Reading & Analysis Area */}
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Chapter Header */}
          <header className="mb-8 border-b border-stone-200/90 pb-6 dark:border-emerald-900/60">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="text-left">
                <div className="mb-1.5 flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>Mabadi al-Usul</span>
                  <span aria-hidden="true">·</span>
                  <span>Mufti Saeed Ahmad Palanpuri</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">Chapter {currentChapter.order}</span>
                </div>
                <h1 className="font-urdu text-2xl font-bold text-stone-900 dark:text-stone-100 sm:text-3xl" dir="rtl">
                  {currentChapter.titleUrdu}
                </h1>
              </div>

              <p className="font-arabic text-2xl text-emerald-900 dark:text-emerald-300 sm:text-3xl">
                {currentChapter.titleArabic}
              </p>
            </div>
            <p className="font-urdu mt-3 text-sm text-stone-600 dark:text-stone-300" dir="rtl">
              {currentChapter.descriptionUrdu}
            </p>
          </header>

          {/* Male-Voice Read Aloud Controls */}
          <div className="mb-6">
            <ReadAloudSettingsBar
              voice={readAloud.voice}
              onVoiceChange={readAloud.setVoice}
              engine={readAloud.engine}
              onEngineChange={readAloud.setEngine}
              playbackRate={readAloud.playbackRate}
              onRateChange={readAloud.setPlaybackRate}
              playingKey={readAloud.playingKey}
              onStop={readAloud.stop}
              notice={readAloud.notice}
              onDismissNotice={readAloud.clearNotice}
            />
          </div>

          {/* Arabic Passage Input Box */}
          <section
            aria-label="Paste Arabic passage for analysis"
            className="no-print mb-10 rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#11241C]"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="mabadi-arabic-input"
                className="font-urdu text-base font-semibold text-stone-900 dark:text-stone-100"
                dir="rtl"
              >
                کتاب کی عربی عبارت یہاں چسپاں کریں
              </label>

              <button
                type="button"
                onClick={() => {
                  setDraftText(currentChapter.sampleArabic);
                  setValidationError(null);
                }}
                className="text-xs font-medium text-emerald-800 hover:underline dark:text-emerald-300 whitespace-nowrap shrink-0"
              >
                Insert sample phrase · مثال شامل کریں
              </button>
            </div>

            <textarea
              id="mabadi-arabic-input"
              dir="rtl"
              rows={4}
              value={draftText}
              onChange={(e) => {
                setDraftText(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="مبادئ الأصول کی کوئی عبارت یا قاعدہ یہاں لکھیں یا چسپاں کریں..."
              className="font-arabic w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-4 py-3 text-xl text-stone-950 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#0B1913] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
            />

            {validationError && (
              <p className="font-urdu mt-2 text-xs font-medium text-red-700 dark:text-red-300" dir="rtl">
                {validationError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                {draftText.length} / {MAX_CHARS} chars
              </span>

              <div className="flex items-center gap-2">
                {draftText && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftText('');
                      setValidationError(null);
                    }}
                    className="rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-emerald-900/70 dark:text-stone-300 dark:hover:bg-[#162E24]"
                  >
                    Clear
                  </button>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleAnalyze()}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 whitespace-nowrap shrink-0"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>تجزیہ جاری ہے...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>Analyze Passage · تحقیق کریں</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Error Banner */}
          {apiError && (
            <div className="no-print mb-8 rounded-xl border border-red-200 bg-red-50/70 p-5 text-center dark:border-red-900/50 dark:bg-red-950/20">
              <p className="font-urdu text-sm font-medium text-red-800 dark:text-red-300" dir="rtl">
                {apiError}
              </p>
              <button
                type="button"
                onClick={() => void handleAnalyze()}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Empty State */}
          {chapterAnalyses.length === 0 && !loading && (
            <div className="rounded-xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center dark:border-emerald-900/70 dark:bg-[#11241C]/50">
              <BookOpen className="mx-auto h-8 w-8 text-stone-400 dark:text-emerald-500/70" />
              <h2 className="font-urdu mt-3 text-lg font-bold text-stone-900 dark:text-stone-100" dir="rtl">
                اس باب میں ابھی کوئی محفوظ تحقیق موجود نہیں
              </h2>
              <p className="font-urdu mt-1.5 text-sm text-stone-600 dark:text-stone-300" dir="rtl">
                اوپر عربی عبارت چسپاں کریں یا نیچے دیے گئے بٹن سے اس باب کی مثالی عبارت کا فوری تجزیہ کریں۔
              </p>
              <button
                type="button"
                onClick={() => {
                  setDraftText(currentChapter.sampleArabic);
                  void handleAnalyze(currentChapter.sampleArabic);
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
              >
                <span>Analyze Sample Passage · مثالی عبارت کی تحقیق</span>
              </button>
            </div>
          )}

          {/* Saved Analyses Stream */}
          <div className="space-y-12">
            {chapterAnalyses.map((analysis, idx) => (
              <article
                key={analysis.id}
                className="border-b border-stone-200/90 pb-10 dark:border-emerald-900/60"
              >
                {/* Passage Header */}
                <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                    <span className="font-mono-tabular font-semibold text-emerald-900 dark:text-emerald-300">
                      Passage {chapterAnalyses.length - idx}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {analysis.words.length} words
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {new Date(analysis.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <ReadAloudButton
                      audioKey={`mabadi-${analysis.id}-ar`}
                      text={analysis.arabicText}
                      lang="ar-SA"
                      label="عربی سنیں"
                      playingKey={readAloud.playingKey}
                      loadingKey={readAloud.loadingKey}
                      onToggle={readAloud.toggleSpeak}
                      size="sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteAnalysis(analysis.id)}
                      aria-label="Delete saved passage analysis"
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-emerald-900/70 dark:text-stone-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {/* Original Arabic Text */}
                <p
                  dir="rtl"
                  className="font-arabic mb-6 text-2xl sm:text-[28px] text-stone-950 dark:text-stone-50"
                >
                  {analysis.arabicText}
                </p>

                {/* Word-by-Word RTL Urdu Cards */}
                <div className="mb-7">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-urdu text-sm font-semibold text-stone-700 dark:text-stone-300" dir="rtl">
                      لفظ بلفظ ترجمہ (کلک کر کے ریویو ڈیک میں محفوظ کریں)
                    </h2>
                  </div>

                  <div dir="rtl" className="flex flex-wrap items-stretch gap-2.5 sm:gap-3">
                    {analysis.words.map((word, wIdx) => {
                      const cardId = getWordCardId(analysis.id, word.arabic);
                      const isSelected =
                        selectedWord?.analysisId === analysis.id &&
                        selectedWord.word.arabic === word.arabic;
                      const isSaved = reviewIds.has(cardId);

                      return (
                        <button
                          key={`${analysis.id}-${wIdx}`}
                          type="button"
                          onClick={() =>
                            setSelectedWord({
                              word,
                              analysisId: analysis.id,
                              chapterOrder: currentChapter.order,
                            })
                          }
                          className={`flex min-w-[118px] max-w-[210px] flex-col items-center justify-between rounded-xl border px-3.5 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                            isSelected
                              ? 'border-emerald-800 bg-emerald-50/70 ring-1 ring-emerald-800/30 dark:border-emerald-400 dark:bg-[#162E24]'
                              : 'border-stone-200/90 bg-white hover:border-emerald-700/50 hover:bg-stone-50/70 dark:border-emerald-900/60 dark:bg-[#11241C] dark:hover:border-emerald-600/60'
                          }`}
                        >
                          <div className="flex w-full items-center justify-end min-h-[14px]">
                            {isSaved && (
                              <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                            )}
                          </div>

                          <div className="font-arabic text-2xl text-stone-950 dark:text-stone-50">
                            {word.arabic}
                          </div>

                          <div className="mt-2 w-full border-t border-stone-100 pt-2 dark:border-emerald-900/40">
                            <div className="font-urdu text-sm font-medium text-emerald-900 dark:text-emerald-300">
                              {word.urduMeaning}
                            </div>
                            <div className="font-urdu mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                              {word.wordClassUrdu}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Flowing Urdu Translation */}
                <section className="space-y-2 border-t border-stone-200/70 pt-6 dark:border-emerald-900/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                        Flowing Urdu Translation
                      </h3>
                      <ReadAloudButton
                        audioKey={`mabadi-${analysis.id}-tr`}
                        text={analysis.urduTranslation}
                        lang="ur-PK"
                        label="ترجمہ سنیں"
                        playingKey={readAloud.playingKey}
                        loadingKey={readAloud.loadingKey}
                        onToggle={readAloud.toggleSpeak}
                      />
                    </div>
                    <span dir="rtl" className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300">
                      بامحاورہ اردو ترجمہ
                    </span>
                  </div>
                  <p dir="rtl" className="font-urdu text-lg sm:text-xl leading-loose text-stone-900 dark:text-stone-100">
                    {analysis.urduTranslation}
                  </p>
                </section>

                {/* Tashreeh & Mafhoom */}
                <section className="mt-6 space-y-2 border-t border-stone-200/70 pt-6 dark:border-emerald-900/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                        01. Tashreeh &amp; Mafhoom
                      </h3>
                      <ReadAloudButton
                        audioKey={`mabadi-${analysis.id}-ts`}
                        text={analysis.tashreehUrdu}
                        lang="ur-PK"
                        label="تشریح سنیں"
                        playingKey={readAloud.playingKey}
                        loadingKey={readAloud.loadingKey}
                        onToggle={readAloud.toggleSpeak}
                      />
                    </div>
                    <span dir="rtl" className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300">
                      تشریح و مفہوم
                    </span>
                  </div>
                  <p dir="rtl" className="font-urdu text-base sm:text-[17px] leading-loose text-stone-800 dark:text-stone-200">
                    {analysis.tashreehUrdu}
                  </p>
                </section>

                {/* Khulasa & Conclusion side-by-side on desktop */}
                <div className="mt-6 grid gap-6 border-t border-stone-200/70 pt-6 dark:border-emerald-900/50 md:grid-cols-2">
                  <section className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                          02. Khulasa
                        </h3>
                        <ReadAloudButton
                          audioKey={`mabadi-${analysis.id}-kh`}
                          text={analysis.khulasaUrdu}
                          lang="ur-PK"
                          label="سنیں"
                          playingKey={readAloud.playingKey}
                          loadingKey={readAloud.loadingKey}
                          onToggle={readAloud.toggleSpeak}
                        />
                      </div>
                      <span dir="rtl" className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300">
                        خلاصہ
                      </span>
                    </div>
                    <p dir="rtl" className="font-urdu text-base leading-loose text-stone-800 dark:text-stone-200">
                      {analysis.khulasaUrdu}
                    </p>
                  </section>

                  <section className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                          03. Conclusion / Principle
                        </h3>
                        <ReadAloudButton
                          audioKey={`mabadi-${analysis.id}-cn`}
                          text={analysis.conclusionUrdu}
                          lang="ur-PK"
                          label="سنیں"
                          playingKey={readAloud.playingKey}
                          loadingKey={readAloud.loadingKey}
                          onToggle={readAloud.toggleSpeak}
                        />
                      </div>
                      <span dir="rtl" className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300">
                        نتیجہ / حاصلِ بحث
                      </span>
                    </div>
                    <p dir="rtl" className="font-urdu text-base leading-loose text-stone-800 dark:text-stone-200">
                      {analysis.conclusionUrdu}
                    </p>
                  </section>
                </div>

                {/* Toggleable Nahvi Tarkeeb */}
                {showNahvi && (
                  <section className="mt-7 space-y-4 rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 dark:border-emerald-900/60 dark:bg-[#0E2018]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        Nahvi Tarkeeb
                      </h3>
                      <span dir="rtl" className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300">
                        نحوی ترکیب — {analysis.nahviTarkeeb.sentenceTypeUrdu}
                      </span>
                    </div>

                    <p dir="rtl" className="font-urdu text-base leading-loose text-stone-800 dark:text-stone-200">
                      {analysis.nahviTarkeeb.summaryUrdu}
                    </p>

                    <div className="overflow-x-auto rounded-lg border border-stone-200/80 bg-white dark:border-emerald-900/50 dark:bg-[#11241C]">
                      <table className="w-full border-collapse text-right" dir="rtl">
                        <thead>
                          <tr className="border-b border-stone-200/80 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/50 dark:bg-[#0B1913] dark:text-stone-300">
                            <th className="px-3.5 py-2.5">الفاظ / مرکب</th>
                            <th className="px-3.5 py-2.5">نحوی حیثیت</th>
                            <th className="px-3.5 py-2.5">اعراب و وضاحت</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
                          {analysis.nahviTarkeeb.breakdown.map((row, rIdx) => (
                            <tr key={rIdx} className="align-top">
                              <td className="px-3.5 py-2.5 font-arabic text-xl text-stone-950 dark:text-stone-50 whitespace-nowrap">
                                {row.phraseArabic}
                              </td>
                              <td className="px-3.5 py-2.5 font-urdu text-sm font-semibold text-emerald-900 dark:text-emerald-300">
                                {row.roleUrdu}
                              </td>
                              <td className="px-3.5 py-2.5 font-urdu text-sm text-stone-700 dark:text-stone-300">
                                {row.irabUrdu}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {/* Toggleable Sarfi Tahqeeq */}
                {showSarfi && (
                  <section className="mt-7 space-y-4 rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 dark:border-emerald-900/60 dark:bg-[#0E2018]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        Sarfi Tahqeeq
                      </h3>
                      <span dir="rtl" className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300">
                        صرفی تحقیق (مادہ، باب، وزن، صیغہ)
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-stone-200/80 bg-white dark:border-emerald-900/50 dark:bg-[#11241C]">
                      <table className="w-full border-collapse text-right" dir="rtl">
                        <thead>
                          <tr className="border-b border-stone-200/80 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/50 dark:bg-[#0B1913] dark:text-stone-300">
                            <th className="px-3.5 py-2.5">کلمہ</th>
                            <th className="px-3.5 py-2.5 text-center">مادہ</th>
                            <th className="px-3.5 py-2.5 text-center">وزن</th>
                            <th className="px-3.5 py-2.5 text-center">باب</th>
                            <th className="px-3.5 py-2.5">صیغہ و قسم</th>
                            <th className="px-3.5 py-2.5">صرفی وضاحت</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
                          {analysis.sarfiTahqeeq.words.map((w, sIdx) => (
                            <tr key={sIdx} className="align-top">
                              <td className="px-3.5 py-2.5 font-arabic text-xl text-stone-950 dark:text-stone-50 whitespace-nowrap">
                                {w.wordArabic}
                              </td>
                              <td className="px-3.5 py-2.5 text-center font-arabic text-base text-emerald-900 dark:text-emerald-300 whitespace-nowrap">
                                {w.root}
                              </td>
                              <td className="px-3.5 py-2.5 text-center font-arabic text-base text-stone-700 dark:text-stone-300 whitespace-nowrap">
                                {w.wazn}
                              </td>
                              <td className="px-3.5 py-2.5 text-center font-urdu text-sm text-stone-700 dark:text-stone-300">
                                {w.bab}
                              </td>
                              <td className="px-3.5 py-2.5 font-urdu text-sm font-medium text-emerald-900 dark:text-emerald-300">
                                {w.wordTypeUrdu} · {w.seeghaUrdu}
                              </td>
                              <td className="px-3.5 py-2.5 font-urdu text-sm text-stone-700 dark:text-stone-300">
                                {w.noteUrdu}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </article>
            ))}
          </div>
        </div>

        {/* Sticky Bottom Word Inspector Bar */}
        {selectedWord && (
          <div className="no-print sticky bottom-4 z-20 mx-auto max-w-3xl px-4">
            <div className="rounded-2xl border border-stone-300/90 bg-white/95 p-4 shadow-lg backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#11241C]/95">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0" dir="rtl">
                  <span className="font-arabic text-3xl text-stone-950 dark:text-stone-50">
                    {selectedWord.word.arabic}
                  </span>
                  <div className="min-w-0">
                    <div className="font-urdu text-base font-semibold text-emerald-900 dark:text-emerald-300">
                      {selectedWord.word.urduMeaning}
                    </div>
                    <div className="font-urdu text-xs text-stone-500 dark:text-stone-400">
                      {selectedWord.word.wordClassUrdu} · مبادئ الأصول باب {selectedWord.chapterOrder}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ReadAloudButton
                    audioKey={`mabadi-word-${selectedWord.analysisId}-${selectedWord.word.arabic}`}
                    text={selectedWord.word.arabic}
                    lang="ar-SA"
                    label="تلفظ"
                    playingKey={readAloud.playingKey}
                    loadingKey={readAloud.loadingKey}
                    onToggle={readAloud.toggleSpeak}
                    size="sm"
                    title="لفظ کا تلفظ مردانہ آواز میں سنیں"
                  />
                  <button
                    type="button"
                    disabled={reviewIds.has(
                      getWordCardId(selectedWord.analysisId, selectedWord.word.arabic),
                    )}
                    onClick={() =>
                      onAddWordToReview({
                        id: getWordCardId(selectedWord.analysisId, selectedWord.word.arabic),
                        arabic: selectedWord.word.arabic,
                        transliteration: `مبادئ الأصول — باب ${selectedWord.chapterOrder}`,
                        english: selectedWord.word.wordClassUrdu,
                        urdu: selectedWord.word.urduMeaning,
                        location: `Mabadi ${selectedWord.chapterOrder}`,
                        audioUrl: null,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:bg-stone-200 disabled:text-stone-500 dark:bg-emerald-500 dark:text-emerald-950 dark:disabled:bg-emerald-900/50 dark:disabled:text-emerald-400 whitespace-nowrap shrink-0"
                  >
                    {reviewIds.has(
                      getWordCardId(selectedWord.analysisId, selectedWord.word.arabic),
                    ) ? (
                      <>
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>In Review</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add to Review</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedWord(null)}
                    aria-label="Close word bar"
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-emerald-900/40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
