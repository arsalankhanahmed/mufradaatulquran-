import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FileText,
  GitBranch,
  Layers,
  ListFilter,
  Moon,
  Plus,
  Printer,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { USUL_SHASHI_LESSONS, USUL_SHASHI_SECTIONS } from '../data/usulShashiCurriculum';
import {
  USUL_SHASHI_EXAM_QUESTIONS,
  type ShashiExamQuestion,
} from '../data/usulShashiExamQuestions';
import { UsulShashiExamPanel } from './UsulShashiExamPanel';
import { ReadAloudButton, ReadAloudSettingsBar } from './ReadAloudControls';
import { useReadAloud } from '../hooks/useReadAloud';
import { matchesSearch, normalizeArabicUrdu } from '../utils/arabicSearch';
import type { MabadiWordItem, ReviewCard, ShashiSessionLesson } from '../types/quran';

interface UsulShashiViewProps {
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

export const UsulShashiView: React.FC<UsulShashiViewProps> = ({
  isDark,
  onToggleTheme,
  reviewCards,
  onAddWordToReview,
}) => {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    USUL_SHASHI_LESSONS[0]?.id || 's-01',
  );
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [showTopSummary, setShowTopSummary] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hidayah_shashi_show_top_summary');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [showNahvi, setShowNahvi] = useState(false);
  const [showSarfi, setShowSarfi] = useState(false);
  const [showExamPanel, setShowExamPanel] = useState(false);
  const [examOnlyCurrentDefault, setExamOnlyCurrentDefault] = useState(false);

  const [customExamQuestions, setCustomExamQuestions] = useState<ShashiExamQuestion[]>(() => {
    try {
      const saved = localStorage.getItem('hidayah_shashi_custom_exam_questions');
      return saved ? (JSON.parse(saved) as ShashiExamQuestion[]) : [];
    } catch {
      return [];
    }
  });

  const [customExamYears, setCustomExamYears] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('hidayah_shashi_custom_exam_years');
      return saved ? (JSON.parse(saved) as Record<string, string[]>) : {};
    } catch {
      return {};
    }
  });

  const [selectedWord, setSelectedWord] = useState<{
    word: MabadiWordItem;
    lessonId: string;
    lessonOrder: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('hidayah_shashi_show_top_summary', String(showTopSummary));
    } catch {
      // ignore
    }
  }, [showTopSummary]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'hidayah_shashi_custom_exam_questions',
        JSON.stringify(customExamQuestions),
      );
    } catch {
      // ignore
    }
  }, [customExamQuestions]);

  useEffect(() => {
    try {
      localStorage.setItem('hidayah_shashi_custom_exam_years', JSON.stringify(customExamYears));
    } catch {
      // ignore
    }
  }, [customExamYears]);

  const readAloud = useReadAloud();
  const readAloudProp = useMemo(
    () => ({
      playingKey: readAloud.playingKey,
      loadingKey: readAloud.loadingKey,
      onToggle: readAloud.toggleSpeak,
    }),
    [readAloud.playingKey, readAloud.loadingKey, readAloud.toggleSpeak],
  );

  const reviewIds = useMemo(() => new Set(reviewCards.map((c) => c.id)), [reviewCards]);

  const currentLesson: ShashiSessionLesson = useMemo(
    () =>
      USUL_SHASHI_LESSONS.find((l) => l.id === selectedLessonId) || USUL_SHASHI_LESSONS[0],
    [selectedLessonId],
  );

  const currentIdx = useMemo(
    () => USUL_SHASHI_LESSONS.findIndex((l) => l.id === currentLesson.id),
    [currentLesson.id],
  );
  const prevLesson = currentIdx > 0 ? USUL_SHASHI_LESSONS[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < USUL_SHASHI_LESSONS.length - 1
      ? USUL_SHASHI_LESSONS[currentIdx + 1]
      : null;

  const filteredLessons = useMemo(() => {
    const hasQuery = normalizeArabicUrdu(searchQuery).length > 0;
    return USUL_SHASHI_LESSONS.filter((lesson) => {
      if (!hasQuery && sectionFilter !== 'all') {
        const sec = USUL_SHASHI_SECTIONS.find((s) => s.id === sectionFilter);
        if (sec && !sec.lessonIds.includes(lesson.id)) return false;
      }
      if (!hasQuery) return true;
      return matchesSearch(searchQuery, [
        lesson.order,
        lesson.titleArabic,
        lesson.titleUrdu,
        lesson.sectionArabic,
        lesson.sectionUrdu,
        lesson.centralIdeaUrdu,
        lesson.topSummary.overviewUrdu,
        lesson.arabicText,
        lesson.tashreehUrdu,
        ...lesson.words.flatMap((w) => [w.arabic, w.urduMeaning]),
      ]);
    });
  }, [searchQuery, sectionFilter]);

  const totalExamCount = USUL_SHASHI_EXAM_QUESTIONS.length + customExamQuestions.length;

  const currentLessonExamCount = useMemo(
    () =>
      USUL_SHASHI_EXAM_QUESTIONS.filter((q) => q.relatedLessonId === currentLesson.id).length +
      customExamQuestions.filter((q) => q.relatedLessonId === currentLesson.id).length,
    [currentLesson.id, customExamQuestions],
  );

  const handleAddCustomQuestion = (q: ShashiExamQuestion) => {
    setCustomExamQuestions((prev) => [q, ...prev]);
  };

  const handleDeleteCustomQuestion = (id: string) => {
    setCustomExamQuestions((prev) => prev.filter((q) => q.id !== id));
    setCustomExamYears((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleAddYearTag = (questionId: string, year: string) => {
    setCustomExamYears((prev) => {
      const existing = prev[questionId] || [];
      if (existing.includes(year)) return prev;
      return { ...prev, [questionId]: [...existing, year] };
    });
  };

  const handleRemoveYearTag = (questionId: string, year: string) => {
    setCustomExamYears((prev) => {
      const existing = prev[questionId] || [];
      return { ...prev, [questionId]: existing.filter((y) => y !== year) };
    });
    setCustomExamQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId ? { ...q, years: q.years.filter((y) => y !== year) } : q,
      ),
    );
  };

  const handleSelectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setShowExamPanel(false);
    setMobileDrawerOpen(false);
    setSelectedWord(null);
    readAloud.stop();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getWordCardId = (lessonId: string, arabic: string) => `shashi:${lessonId}:${arabic}`;

  const handleExportCsv = () => {
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [['سبق', 'عربی لفظ', 'اردو معنی', 'صرفی / نحوی نوعیت'].join(',')];
    for (const w of currentLesson.words) {
      rows.push(
        [esc(currentLesson.titleUrdu), esc(w.arabic), esc(w.urduMeaning), esc(w.wordClassUrdu)].join(
          ',',
        ),
      );
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hidayah-usul-al-shashi-${currentLesson.order}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fullTranslationText = currentLesson.lineByLineTranslation
    .map((l) => l.urduSentence)
    .filter(Boolean)
    .join(' ۔ ');

  const topSummaryAudioText = [
    currentLesson.topSummary.overviewUrdu,
    ...currentLesson.topSummary.keyRulesUrdu,
    ...currentLesson.topSummary.takeawaysUrdu,
  ]
    .filter(Boolean)
    .join(' ۔ ');

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-stone-200/90 px-4 py-3.5 dark:border-emerald-900/60">
        <div className="min-w-0">
          <h2 className="font-urdu text-base font-bold text-stone-900 dark:text-stone-100">
            أصول الشاشي — مکمل نصاب
          </h2>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Aligned with Aasan Usul-e-Fiqh · {USUL_SHASHI_LESSONS.length} Lessons
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="Close Usul al-Shashi menu"
          className="lg:hidden rounded-md p-1.5 text-stone-500 hover:bg-stone-200/60 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-emerald-900/40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-2.5 border-b border-stone-200/70 p-3 dark:border-emerald-900/50">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lesson / باب تلاش کریں"
            aria-label="Search Usul al-Shashi lessons"
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSectionFilter('all')}
            className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              sectionFilter === 'all'
                ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                : 'bg-stone-200/60 text-stone-700 hover:bg-stone-200 dark:bg-emerald-950/60 dark:text-stone-300'
            }`}
          >
            All ({USUL_SHASHI_LESSONS.length})
          </button>
          {USUL_SHASHI_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSectionFilter(sec.id)}
              className={`rounded-md px-2 py-1 font-urdu text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                sectionFilter === sec.id
                  ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                  : 'bg-stone-200/60 text-stone-700 hover:bg-stone-200 dark:bg-emerald-950/60 dark:text-stone-300'
              }`}
            >
              {sec.shortLabelUrdu}
            </button>
          ))}
        </div>
      </div>

      <div className="scholar-scroll flex-1 overflow-y-auto px-2 py-2.5">
        {filteredLessons.length === 0 ? (
          <div className="px-3 py-6 text-center space-y-2">
            <p className="font-urdu text-xs text-stone-500 dark:text-stone-400">
              کوئی سبق تلاش کے مطابق نہیں ملا۔
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSectionFilter('all');
              }}
              className="rounded-md border border-emerald-700/30 bg-emerald-50 px-3 py-1 font-urdu text-xs font-semibold text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              تلاش اور فلٹر صاف کریں
            </button>
          </div>
        ) : (
          <ul className="space-y-1">
            {filteredLessons.map((lesson) => {
              const active = lesson.id === currentLesson.id;
              return (
                <li key={lesson.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectLesson(lesson.id)}
                    className={`flex w-full items-start justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'bg-emerald-900 text-white dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'text-stone-700 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-emerald-900/35'
                    }`}
                  >
                    <span
                      className={`font-mono-tabular mt-0.5 w-6 shrink-0 text-[10px] ${
                        active
                          ? 'text-emerald-200 dark:text-emerald-300'
                          : 'text-stone-400 dark:text-stone-500'
                      }`}
                    >
                      {lesson.order}
                    </span>

                    <div className="min-w-0 flex-1 text-right" dir="rtl">
                      <div
                        className={`font-arabic text-[15px] leading-snug ${
                          active
                            ? 'text-white dark:text-emerald-100'
                            : 'text-stone-900 dark:text-stone-100'
                        }`}
                      >
                        {lesson.titleArabic}
                      </div>
                      <div
                        className={`font-urdu text-[11px] truncate ${
                          active
                            ? 'text-emerald-100/90 dark:text-emerald-300/85'
                            : 'text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        {lesson.titleUrdu}
                      </div>
                      <div
                        className={`font-urdu text-[10px] ${
                          active
                            ? 'text-emerald-200'
                            : 'text-emerald-800 dark:text-emerald-400'
                        }`}
                      >
                        {lesson.sectionUrdu} · مکمل ✓
                      </div>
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
        <div className="sticky top-[112px] h-[calc(100vh-7rem)]">{sidebarContent}</div>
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
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Stage */}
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
                <span>Lessons ({currentLesson.order})</span>
              </button>

              <span className="text-xs text-stone-500 dark:text-stone-400">
                <span className="font-mono-tabular">
                  Lesson {currentLesson.order} / {USUL_SHASHI_LESSONS.length}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-urdu">آسان اصولِ فقہ کی روشنی میں</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setExamOnlyCurrentDefault(false);
                  setShowExamPanel((v) => !v);
                }}
                aria-pressed={showExamPanel}
                title="امتحانی سوالات اور سال دیکھیں"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-urdu text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  showExamPanel
                    ? 'border-amber-700 bg-amber-700 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-amber-950'
                    : 'border-amber-300 bg-amber-50/80 text-amber-900 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-900/50'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>امتحانی سوالات ({totalExamCount})</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                title="Download lesson vocabulary as CSV"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                title="Print lesson"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>

              <div className="flex flex-wrap items-center gap-1.5 border-l border-stone-200 pl-2 dark:border-emerald-900/70">
                <button
                  type="button"
                  onClick={() => setShowTopSummary((v) => !v)}
                  aria-pressed={showTopSummary}
                  title="ابتدائی خلاصہ دکھائیں یا چھپائیں"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    showTopSummary
                      ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200'
                  }`}
                >
                  {showTopSummary ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span className="font-urdu">خلاصہ</span>
                </button>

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

        {/* Reading Stage or Exam Questions Panel */}
        {showExamPanel ? (
          <UsulShashiExamPanel
            key={examOnlyCurrentDefault ? `curr-${currentLesson.id}` : 'all-exams'}
            currentLessonId={currentLesson.id}
            onlyCurrentLessonDefault={examOnlyCurrentDefault}
            customQuestions={customExamQuestions}
            customYearsMap={customExamYears}
            onAddCustomQuestion={handleAddCustomQuestion}
            onDeleteCustomQuestion={handleDeleteCustomQuestion}
            onAddYearTag={handleAddYearTag}
            onRemoveYearTag={handleRemoveYearTag}
            onOpenLesson={handleSelectLesson}
            onClose={() => setShowExamPanel(false)}
            readAloud={readAloudProp}
          />
        ) : (
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Chapter / Lesson Header */}
          <header className="mb-8 border-b border-stone-200/90 pb-6 dark:border-emerald-900/60">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="text-left">
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>Usul al-Shashi</span>
                  <span aria-hidden="true">·</span>
                  <span>Aasan Usul-e-Fiqh</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">Session {currentLesson.order}</span>
                  {currentLessonExamCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => {
                          setExamOnlyCurrentDefault(true);
                          setShowExamPanel(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 font-urdu text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-200"
                      >
                        <FileText className="h-3 w-3" />
                        <span>{currentLessonExamCount} امتحانی سوال</span>
                      </button>
                    </>
                  )}
                </div>
                <h1
                  className="font-urdu text-2xl font-bold text-stone-900 dark:text-stone-100 sm:text-3xl"
                  dir="rtl"
                >
                  {currentLesson.titleUrdu}
                </h1>
              </div>

              <div className="text-right" dir="rtl">
                <p className="font-arabic text-2xl text-emerald-900 dark:text-emerald-300 sm:text-3xl">
                  {currentLesson.titleArabic}
                </p>
                <p className="font-urdu mt-1 text-xs text-stone-500 dark:text-stone-400">
                  {currentLesson.sectionArabic} · {currentLesson.sectionUrdu}
                </p>
              </div>
            </div>
          </header>

          {/* Read Aloud Settings Bar */}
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

          {/* TOP SUMMARY (KHULASA) WITH SHOW / HIDE TOGGLE */}
          <section
            aria-label="Top Summary and Key Rules"
            className="mb-8 rounded-xl border border-stone-200/90 bg-white dark:border-emerald-900/60 dark:bg-[#11241C]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  Top Summary (Khulasa) &amp; Key Usul Rules
                </h2>
                <p
                  dir="rtl"
                  className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
                >
                  ابتدائی خلاصہ اور بنیادی قواعد (آسان اصولِ فقہ)
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                {showTopSummary && (
                  <ReadAloudButton
                    audioKey={`shashi-top-sum-${currentLesson.id}`}
                    text={topSummaryAudioText}
                    lang="ur-PK"
                    label="خلاصہ سنیں"
                    playingKey={readAloud.playingKey}
                    loadingKey={readAloud.loadingKey}
                    onToggle={readAloud.toggleSpeak}
                    size="sm"
                    title="ابتدائی خلاصہ مردانہ آواز میں سنیں"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setShowTopSummary((v) => !v)}
                  aria-expanded={showTopSummary}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-urdu text-xs font-semibold text-stone-700 transition-colors hover:border-emerald-700/50 hover:text-emerald-900 dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-200 dark:hover:text-emerald-300 whitespace-nowrap shrink-0"
                >
                  {showTopSummary ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span>خلاصہ چھپائیں</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      <span>خلاصہ دکھائیں</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {showTopSummary && (
              <div
                dir="rtl"
                className="space-y-5 border-t border-stone-200/70 px-5 py-5 sm:px-6 dark:border-emerald-900/50"
              >
                <p className="font-urdu text-base leading-loose text-stone-800 dark:text-stone-200">
                  {currentLesson.topSummary.overviewUrdu}
                </p>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                    <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                      بنیادی اصول اور ضوابط
                    </h3>
                    <ul className="list-disc space-y-2 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
                      {currentLesson.topSummary.keyRulesUrdu.map((rule, idx) => (
                        <li key={idx}>{rule}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                    <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                      فوری یادداشت کے نکات
                    </h3>
                    <ul className="list-disc space-y-2 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
                      {currentLesson.topSummary.takeawaysUrdu.map((pt, idx) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* SECTION 1: اصل عربی عبارت مع اعراب */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  01. Arabic Text with Full Diacritics (Ibarat ma&apos;a A&apos;raab)
                </h2>
                <ReadAloudButton
                  audioKey={`shashi-ar-${currentLesson.id}`}
                  text={currentLesson.arabicText}
                  lang="ar-SA"
                  label="عربی سنیں"
                  playingKey={readAloudProp.playingKey}
                  loadingKey={readAloudProp.loadingKey}
                  onToggle={readAloudProp.onToggle}
                />
              </div>
              <span
                dir="rtl"
                className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
              >
                اصل عربی عبارت (مع اعراب)
              </span>
            </div>

            <p
              dir="rtl"
              className="font-arabic rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 text-2xl sm:text-[28px] leading-[2.2] text-stone-950 dark:border-emerald-900/60 dark:bg-[#11241C] dark:text-stone-50"
            >
              {currentLesson.arabicText}
            </p>
          </section>

          {/* SECTION 2: لفظ بہ لفظ ترجمہ */}
          <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                02. Word-by-Word Breakdown
              </h2>
              <span
                dir="rtl"
                className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
              >
                لفظ بہ لفظ ترجمہ (ریویو ڈیک میں محفوظ کرنے کے لیے کلک کریں)
              </span>
            </div>

            <div dir="rtl" className="flex flex-wrap items-stretch gap-2.5 sm:gap-3">
              {currentLesson.words.map((word, wIdx) => {
                const cardId = getWordCardId(currentLesson.id, word.arabic);
                const isSelected =
                  selectedWord?.lessonId === currentLesson.id &&
                  selectedWord.word.arabic === word.arabic;
                const isSaved = reviewIds.has(cardId);

                return (
                  <button
                    key={`${currentLesson.id}-w-${wIdx}`}
                    type="button"
                    onClick={() =>
                      setSelectedWord({
                        word,
                        lessonId: currentLesson.id,
                        lessonOrder: currentLesson.order,
                      })
                    }
                    className={`flex min-w-[126px] max-w-[230px] flex-col items-center justify-between rounded-xl border px-3.5 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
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
          </section>

          {/* SECTION 3: بامحاورہ ترجمہ */}
          <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  03. Accurate Translation (Tarjuma)
                </h2>
                <ReadAloudButton
                  audioKey={`shashi-tr-${currentLesson.id}`}
                  text={fullTranslationText}
                  lang="ur-PK"
                  label="ترجمہ سنیں"
                  playingKey={readAloudProp.playingKey}
                  loadingKey={readAloudProp.loadingKey}
                  onToggle={readAloudProp.onToggle}
                />
              </div>
              <span
                dir="rtl"
                className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
              >
                بامحاورہ / سطر بہ سطر ترجمہ
              </span>
            </div>

            <div className="divide-y divide-stone-200/70 rounded-xl border border-stone-200/90 bg-white dark:divide-emerald-900/50 dark:border-emerald-900/60 dark:bg-[#11241C]">
              {currentLesson.lineByLineTranslation.map((line, lIdx) => (
                <div key={lIdx} className="space-y-2 p-4 sm:p-5" dir="rtl">
                  <p className="font-arabic text-xl leading-[2] text-stone-950 dark:text-stone-50">
                    {line.arabicSentence}
                  </p>
                  <p className="font-urdu text-base sm:text-[17px] leading-loose text-stone-700 dark:text-stone-200">
                    {line.urduSentence}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 4: مفصل تشریح (آسان اصولِ فقہ) */}
          <section className="mt-8 space-y-4 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  04. Detailed Explanation (Informed by Aasan Usul-e-Fiqh)
                </h2>
                <ReadAloudButton
                  audioKey={`shashi-tashreeh-${currentLesson.id}`}
                  text={currentLesson.tashreehUrdu}
                  lang="ur-PK"
                  label="تشریح سنیں"
                  playingKey={readAloudProp.playingKey}
                  loadingKey={readAloudProp.loadingKey}
                  onToggle={readAloudProp.onToggle}
                />
              </div>
              <span
                dir="rtl"
                className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
              >
                مفصل تشریح (آسان اصولِ فقہ کی روشنی میں)
              </span>
            </div>

            <div
              dir="rtl"
              className="rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#11241C]"
            >
              <p className="font-urdu text-xs text-stone-500 dark:text-stone-400">
                {currentLesson.referenceNoteUrdu}
              </p>
              <p className="font-urdu mt-3 text-base sm:text-[17px] leading-loose text-stone-800 dark:text-stone-200">
                {currentLesson.tashreehUrdu}
              </p>
            </div>
          </section>

          {/* SECTION 5: مرکزی خیال */}
          <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  05. Central Idea (Markazi Khayal)
                </h2>
                <ReadAloudButton
                  audioKey={`shashi-idea-${currentLesson.id}`}
                  text={currentLesson.centralIdeaUrdu}
                  lang="ur-PK"
                  label="مرکزی خیال سنیں"
                  playingKey={readAloudProp.playingKey}
                  loadingKey={readAloudProp.loadingKey}
                  onToggle={readAloudProp.onToggle}
                />
              </div>
              <span
                dir="rtl"
                className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
              >
                مرکزی خیال
              </span>
            </div>

            <div
              dir="rtl"
              className="rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#11241C]"
            >
              <p className="font-urdu text-base sm:text-[17px] leading-loose text-stone-900 dark:text-stone-100">
                {currentLesson.centralIdeaUrdu}
              </p>
            </div>
          </section>

          {/* SECTION 6: عملی مثالیں (قدیم فقہی و جدید عصری) */}
          <section className="mt-8 space-y-4 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  06. Practical Examples (Classical &amp; Modern Application)
                </h2>
                <ReadAloudButton
                  audioKey={`shashi-examples-${currentLesson.id}`}
                  text={currentLesson.practicalExamples
                    .map(
                      (ex) =>
                        `${ex.titleUrdu} ۔ قدیم مثال: ${ex.classicalExampleUrdu} ۔ جدید مثال: ${ex.modernExampleUrdu}`,
                    )
                    .join(' ۔ ')}
                  lang="ur-PK"
                  label="مثالیں سنیں"
                  playingKey={readAloudProp.playingKey}
                  loadingKey={readAloudProp.loadingKey}
                  onToggle={readAloudProp.onToggle}
                />
              </div>
              <span
                dir="rtl"
                className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
              >
                عملی مثالیں (قدیم فقہی و جدید عصری تطبیق)
              </span>
            </div>

            <div className="space-y-4">
              {currentLesson.practicalExamples.map((ex, eIdx) => (
                <div
                  key={eIdx}
                  dir="rtl"
                  className="rounded-xl border border-stone-200/90 bg-white p-5 dark:border-emerald-900/60 dark:bg-[#11241C]"
                >
                  <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                    {eIdx + 1}. {ex.titleUrdu}
                  </h3>
                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                      <div className="font-urdu text-xs font-bold text-stone-600 dark:text-stone-400">
                        قدیم فقہی مثال (Classical Fiqhi Example)
                      </div>
                      <p className="font-urdu mt-1.5 text-sm leading-loose text-stone-800 dark:text-stone-200">
                        {ex.classicalExampleUrdu}
                      </p>
                    </div>
                    <div className="rounded-lg border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                      <div className="font-urdu text-xs font-bold text-emerald-900 dark:text-emerald-300">
                        جدید عصری مثال (Modern-Day Application)
                      </div>
                      <p className="font-urdu mt-1.5 text-sm leading-loose text-stone-800 dark:text-stone-200">
                        {ex.modernExampleUrdu}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 7: نتیجہ اور حاصلِ بحث */}
          <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  07. Conclusion (Natija)
                </h2>
                <ReadAloudButton
                  audioKey={`shashi-natija-${currentLesson.id}`}
                  text={currentLesson.conclusionUrdu}
                  lang="ur-PK"
                  label="نتیجہ سنیں"
                  playingKey={readAloudProp.playingKey}
                  loadingKey={readAloudProp.loadingKey}
                  onToggle={readAloudProp.onToggle}
                />
              </div>
              <span
                dir="rtl"
                className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
              >
                نتیجہ اور حاصلِ بحث
              </span>
            </div>

            <div
              dir="rtl"
              className="rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#0E2018]"
            >
              <p className="font-urdu text-base leading-loose text-stone-900 dark:text-stone-100">
                {currentLesson.conclusionUrdu}
              </p>
            </div>
          </section>

          {/* Toggleable Nahvi Tarkeeb */}
          {showNahvi && (
            <section className="mt-8 space-y-4 rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 dark:border-emerald-900/60 dark:bg-[#0E2018]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Nahvi Tarkeeb
                </h3>
                <span
                  dir="rtl"
                  className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
                >
                  نحوی ترکیب — {currentLesson.nahviTarkeeb.sentenceTypeUrdu}
                </span>
              </div>

              <p
                dir="rtl"
                className="font-urdu text-base leading-loose text-stone-800 dark:text-stone-200"
              >
                {currentLesson.nahviTarkeeb.summaryUrdu}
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
                    {currentLesson.nahviTarkeeb.breakdown.map((row, rIdx) => (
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
            <section className="mt-8 space-y-4 rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 dark:border-emerald-900/60 dark:bg-[#0E2018]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Sarfi Tahqeeq
                </h3>
                <span
                  dir="rtl"
                  className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
                >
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
                    {currentLesson.sarfiTahqeeq.words.map((w, sIdx) => (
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

          {/* Previous / Next Session Navigation */}
          <nav
            aria-label="Lesson navigation"
            className="no-print mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/80 pt-6 dark:border-emerald-900/50"
          >
            <div>
              {prevLesson && (
                <button
                  type="button"
                  onClick={() => handleSelectLesson(prevLesson.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span className="font-urdu">
                    پچھلا سبق ({prevLesson.order}): {prevLesson.titleUrdu}
                  </span>
                </button>
              )}
            </div>

            <div>
              {nextLesson && (
                <button
                  type="button"
                  onClick={() => handleSelectLesson(nextLesson.id)}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
                >
                  <span className="font-urdu">
                    اگلا سبق ({nextLesson.order}): {nextLesson.titleUrdu}
                  </span>
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
            </div>
          </nav>
        </div>
        )}

        {/* Sticky Bottom Word Inspector Bar */}
        {!showExamPanel && selectedWord && (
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
                      {selectedWord.word.wordClassUrdu} · أصول الشاشي
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ReadAloudButton
                    audioKey={`shashi-word-${selectedWord.lessonId}-${selectedWord.word.arabic}`}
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
                      getWordCardId(selectedWord.lessonId, selectedWord.word.arabic),
                    )}
                    onClick={() =>
                      onAddWordToReview({
                        id: getWordCardId(selectedWord.lessonId, selectedWord.word.arabic),
                        arabic: selectedWord.word.arabic,
                        transliteration: `أصول الشاشي — سبق ${selectedWord.lessonOrder}`,
                        english: selectedWord.word.wordClassUrdu,
                        urdu: selectedWord.word.urduMeaning,
                        location: `Shashi ${selectedWord.lessonOrder}`,
                        audioUrl: null,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:bg-stone-200 disabled:text-stone-500 dark:bg-emerald-500 dark:text-emerald-950 dark:disabled:bg-emerald-900/50 dark:disabled:text-emerald-400 whitespace-nowrap shrink-0"
                  >
                    {reviewIds.has(
                      getWordCardId(selectedWord.lessonId, selectedWord.word.arabic),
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
