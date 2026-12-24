import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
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
import { KAFIYAH_LESSONS, KAFIYAH_SECTIONS } from '../data/kafiyahCurriculum';
import {
  KAFIYAH_EXAM_QUESTIONS,
  type KafiyahExamQuestion,
} from '../data/kafiyahExamQuestions';
import { KafiyahExamPanel } from './KafiyahExamPanel';
import { ReadAloudButton, ReadAloudSettingsBar } from './ReadAloudControls';
import { useReadAloud } from '../hooks/useReadAloud';
import { matchesSearch, normalizeArabicUrdu } from '../utils/arabicSearch';
import type { KafiyahLesson, MabadiWordItem, ReviewCard } from '../types/quran';

interface KafiyahViewProps {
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

export const KafiyahView: React.FC<KafiyahViewProps> = ({
  isDark,
  onToggleTheme,
  reviewCards,
  onAddWordToReview,
}) => {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    KAFIYAH_LESSONS[0]?.id || 'k-01',
  );
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [onlyPastPapers, setOnlyPastPapers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [showTopSummary, setShowTopSummary] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hidayah_kafiyah_show_top_summary');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [showNahvi, setShowNahvi] = useState(false);
  const [showSarfi, setShowSarfi] = useState(false);
  const [showLessonPastPapers, setShowLessonPastPapers] = useState(true);
  const [expandedLessonExamIds, setExpandedLessonExamIds] = useState<Set<string>>(() => new Set());
  const [showExamPanel, setShowExamPanel] = useState(false);
  const [examOnlyCurrentDefault, setExamOnlyCurrentDefault] = useState(false);

  const [customExamQuestions, setCustomExamQuestions] = useState<KafiyahExamQuestion[]>(() => {
    try {
      const saved = localStorage.getItem('hidayah_kafiyah_custom_exam_questions');
      return saved ? (JSON.parse(saved) as KafiyahExamQuestion[]) : [];
    } catch {
      return [];
    }
  });

  const [customExamYears, setCustomExamYears] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('hidayah_kafiyah_custom_exam_years');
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
      localStorage.setItem('hidayah_kafiyah_show_top_summary', String(showTopSummary));
    } catch {
      // ignore
    }
  }, [showTopSummary]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'hidayah_kafiyah_custom_exam_questions',
        JSON.stringify(customExamQuestions),
      );
    } catch {
      // ignore
    }
  }, [customExamQuestions]);

  useEffect(() => {
    try {
      localStorage.setItem('hidayah_kafiyah_custom_exam_years', JSON.stringify(customExamYears));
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

  const currentLesson: KafiyahLesson = useMemo(
    () => KAFIYAH_LESSONS.find((l) => l.id === selectedLessonId) || KAFIYAH_LESSONS[0],
    [selectedLessonId],
  );

  const currentIdx = useMemo(
    () => KAFIYAH_LESSONS.findIndex((l) => l.id === currentLesson.id),
    [currentLesson.id],
  );
  const prevLesson = currentIdx > 0 ? KAFIYAH_LESSONS[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < KAFIYAH_LESSONS.length - 1
      ? KAFIYAH_LESSONS[currentIdx + 1]
      : null;

  const lessonExamMetaMap = useMemo(() => {
    const map = new Map<string, { count: number; verifiedCount: number; years: string[] }>();
    const allQ = [...customExamQuestions, ...KAFIYAH_EXAM_QUESTIONS];
    for (const q of allQ) {
      const existing = map.get(q.relatedLessonId) || { count: 0, verifiedCount: 0, years: [] };
      const combinedYears = Array.from(new Set([...q.years, ...(customExamYears[q.id] || [])]));
      existing.count += 1;
      if (combinedYears.length > 0) existing.verifiedCount += 1;
      for (const y of combinedYears) {
        if (!existing.years.includes(y)) existing.years.push(y);
      }
      map.set(q.relatedLessonId, existing);
    }
    return map;
  }, [customExamQuestions, customExamYears]);

  const currentLessonExamQuestions = useMemo(() => {
    const combined: (KafiyahExamQuestion & { combinedYears: string[] })[] = [];
    for (const q of [...customExamQuestions, ...KAFIYAH_EXAM_QUESTIONS]) {
      if (q.relatedLessonId !== currentLesson.id) continue;
      combined.push({
        ...q,
        combinedYears: Array.from(new Set([...q.years, ...(customExamYears[q.id] || [])])),
      });
    }
    return combined;
  }, [currentLesson.id, customExamQuestions, customExamYears]);

  const filteredLessons = useMemo(() => {
    const hasQuery = normalizeArabicUrdu(searchQuery).length > 0;
    return KAFIYAH_LESSONS.filter((lesson) => {
      if (!hasQuery && sectionFilter !== 'all') {
        const sec = KAFIYAH_SECTIONS.find((s) => s.id === sectionFilter);
        if (sec && !sec.lessonIds.includes(lesson.id)) return false;
      }
      if (!hasQuery && onlyPastPapers) {
        const meta = lessonExamMetaMap.get(lesson.id);
        if (!meta || meta.verifiedCount === 0) return false;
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
        lesson.topSummary.centralRuleUrdu,
        lesson.arabicText,
        lesson.tashreehUrdu,
        ...lesson.words.flatMap((w) => [w.arabic, w.urduMeaning]),
      ]);
    });
  }, [searchQuery, sectionFilter, onlyPastPapers, lessonExamMetaMap]);

  const verifiedLessonsCount = useMemo(() => {
    let n = 0;
    for (const l of KAFIYAH_LESSONS) {
      if ((lessonExamMetaMap.get(l.id)?.verifiedCount || 0) > 0) n += 1;
    }
    return n;
  }, [lessonExamMetaMap]);

  const totalExamCount = KAFIYAH_EXAM_QUESTIONS.length + customExamQuestions.length;

  const handleAddCustomQuestion = (q: KafiyahExamQuestion) => {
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
    setExpandedLessonExamIds(new Set());
    readAloud.stop();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleLessonExamItem = (id: string) => {
    setExpandedLessonExamIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getWordCardId = (lessonId: string, arabic: string) => `kafiyah:${lessonId}:${arabic}`;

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
    a.download = `hidayah-al-kafiyah-${currentLesson.order}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fullTranslationText = currentLesson.lineByLineTranslation
    .map((l) => l.urduSentence)
    .filter(Boolean)
    .join(' ۔ ');

  const topSummaryAudioText = [
    currentLesson.topSummary.overviewUrdu,
    currentLesson.topSummary.centralRuleUrdu,
    ...currentLesson.topSummary.keyRulesUrdu,
    ...currentLesson.topSummary.takeawaysUrdu,
  ]
    .filter(Boolean)
    .join(' ۔ ');

  const currentLessonMeta = lessonExamMetaMap.get(currentLesson.id);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-stone-200/90 px-4 py-3.5 dark:border-emerald-900/60">
        <div className="min-w-0">
          <h2 className="font-urdu text-base font-bold text-stone-900 dark:text-stone-100">
            الكافية في النحو — مکمل نصاب
          </h2>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Ibn al-Hajib &amp; Sharh al-Jami · {KAFIYAH_LESSONS.length} Lessons
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="Close Al-Kafiyah menu"
          className="rounded-md p-1.5 text-stone-500 hover:bg-stone-200/60 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-emerald-900/40 lg:hidden"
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
            aria-label="Search Al-Kafiyah lessons"
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSectionFilter('all')}
            className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              sectionFilter === 'all'
                ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                : 'bg-stone-200/60 text-stone-700 hover:bg-stone-200 dark:bg-emerald-950/60 dark:text-stone-300'
            }`}
          >
            All ({KAFIYAH_LESSONS.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyPastPapers((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 font-urdu text-[11px] font-medium transition-colors ${
              onlyPastPapers
                ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-amber-950'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-200'
            }`}
          >
            <Calendar className="h-3 w-3" />
            <span>Past Paper ({verifiedLessonsCount})</span>
          </button>
          {KAFIYAH_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSectionFilter(sec.id)}
              className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 font-urdu text-[11px] font-medium transition-colors ${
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
              کوئی سبق تلاش یا فلٹر کے مطابق نہیں ملا۔
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSectionFilter('all');
                setOnlyPastPapers(false);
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
              const examMeta = lessonExamMetaMap.get(lesson.id);
              const hasVerified = (examMeta?.verifiedCount || 0) > 0;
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
                        className={`font-urdu truncate text-[11px] ${
                          active
                            ? 'text-emerald-100/90 dark:text-emerald-300/85'
                            : 'text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        {lesson.titleUrdu}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-urdu text-[10px] ${
                            active
                              ? 'text-emerald-200'
                              : 'text-emerald-800 dark:text-emerald-400'
                          }`}
                        >
                          مکمل ✓
                        </span>
                        {hasVerified && examMeta && (
                          <span
                            className={`rounded px-1.5 py-0.2 font-mono-tabular text-[10px] font-semibold ${
                              active
                                ? 'bg-amber-400/25 text-amber-100'
                                : 'bg-amber-100/90 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200'
                            }`}
                          >
                            {examMeta.years.slice(0, 2).join('، ')}
                            {examMeta.years.length > 2 ? ` +${examMeta.years.length - 2}` : ''}
                          </span>
                        )}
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
      <aside className="no-print hidden w-80 shrink-0 border-r border-stone-200/90 bg-[#F4F2EC]/70 dark:border-emerald-900/60 dark:bg-[#0D1E17] lg:block">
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
      <div className="min-w-0 flex-1">
        {/* Workspace Toolbar */}
        <div className="no-print border-b border-stone-200/90 bg-white/80 px-4 py-3 dark:border-emerald-900/60 dark:bg-[#10221A]/80 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 lg:hidden"
              >
                <ListFilter className="h-3.5 w-3.5" />
                <span>Lessons ({currentLesson.order})</span>
              </button>

              <span className="text-xs text-stone-500 dark:text-stone-400">
                <span className="font-mono-tabular">
                  Lesson {currentLesson.order} / {KAFIYAH_LESSONS.length}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-urdu">شرحِ جامی کی روشنی میں</span>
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
                title="امتحانی سوالات اور تصدیق شدہ سال دیکھیں"
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 font-urdu text-xs font-semibold transition-colors ${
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
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                title="Print lesson"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>

              <div className="flex flex-wrap items-center gap-1.5 border-l border-stone-200 pl-2 dark:border-emerald-900/70">
                <button
                  type="button"
                  onClick={() => setShowTopSummary((v) => !v)}
                  aria-pressed={showTopSummary}
                  title="ابتدائی خلاصہ دکھائیں یا چھپائیں"
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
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
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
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
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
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
          <KafiyahExamPanel
            key={examOnlyCurrentDefault ? `kcurr-${currentLesson.id}` : 'all-kexams'}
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
                    <span>Al-Kafiyah</span>
                    <span aria-hidden="true">·</span>
                    <span>Sharh al-Jami</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">Lesson {currentLesson.order}</span>
                    {currentLessonMeta && currentLessonMeta.count > 0 && (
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
                          <span>
                            {currentLessonMeta.years.length > 0
                              ? `وفاق المدارس: ${currentLessonMeta.years.join('، ')}`
                              : `${currentLessonMeta.count} اہم امتحانی سوال`}
                          </span>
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
              aria-label="Top Summary and Central Grammatical Rule"
              className="mb-8 rounded-xl border border-stone-200/90 bg-white dark:border-emerald-900/60 dark:bg-[#11241C]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    Top Summary (Khulasa) &amp; Central Grammatical Rule
                  </h2>
                  <p
                    dir="rtl"
                    className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
                  >
                    ابتدائی خلاصہ اور مرکزی قاعدہ (الکافیہ)
                  </p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  {showTopSummary && (
                    <ReadAloudButton
                      audioKey={`kafiyah-top-sum-${currentLesson.id}`}
                      text={topSummaryAudioText}
                      lang="ur-PK"
                      label="خلاصہ سنیں"
                      playingKey={readAloud.playingKey}
                      loadingKey={readAloud.loadingKey}
                      onToggle={readAloud.toggleSpeak}
                      size="sm"
                      title="ابتدائی خلاصہ سنیں"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setShowTopSummary((v) => !v)}
                    aria-expanded={showTopSummary}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-urdu text-xs font-semibold text-stone-700 transition-colors hover:border-emerald-700/50 hover:text-emerald-900 dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-200 dark:hover:text-emerald-300"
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
                  className="space-y-4 border-t border-stone-200/70 px-5 py-5 sm:px-6 dark:border-emerald-900/50"
                >
                  <p className="font-urdu text-base leading-loose text-stone-800 dark:text-stone-200">
                    {currentLesson.topSummary.overviewUrdu}
                  </p>

                  <div className="rounded-xl border-r-4 border-emerald-800 bg-emerald-50/70 px-4 py-3 dark:border-emerald-400 dark:bg-emerald-950/35">
                    <div className="font-urdu text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      مرکزی قاعدہ (Central Rule)
                    </div>
                    <p className="font-urdu mt-1 text-sm font-semibold leading-loose text-stone-900 dark:text-stone-100">
                      {currentLesson.topSummary.centralRuleUrdu}
                    </p>
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                      <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                        کلیدی نحوی قواعد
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
                    01. Original Arabic Text with Full Diacritics (Ibarat ma&apos;a A&apos;raab)
                  </h2>
                  <ReadAloudButton
                    audioKey={`kafiyah-ar-${currentLesson.id}`}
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
                  متنِ الکافیہ (مع مکمل اعراب)
                </span>
              </div>

              <p
                dir="rtl"
                className="font-arabic rounded-xl border border-stone-200/90 bg-white p-5 text-2xl leading-[2.2] text-stone-950 sm:p-6 sm:text-[28px] dark:border-emerald-900/60 dark:bg-[#11241C] dark:text-stone-50"
              >
                {currentLesson.arabicText}
              </p>
            </section>

            {/* SECTION 2: لفظ بہ لفظ ترجمہ */}
            <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  02. Key Vocabulary (Alfaz wa Ma&apos;ani)
                </h2>
                <span
                  dir="rtl"
                  className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
                >
                  لفظ بہ لفظ معانی (ریویو ڈیک میں شامل کرنے کے لیے کلک کریں)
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
                      <div className="flex min-h-[14px] w-full items-center justify-end">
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

            {/* SECTION 3: سلیس اردو ترجمہ */}
            <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    03. Idiomatic Urdu Translation (Salis Tarjuma)
                  </h2>
                  <ReadAloudButton
                    audioKey={`kafiyah-tr-${currentLesson.id}`}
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
                  سلیس / سطر بہ سطر اردو ترجمہ
                </span>
              </div>

              <div className="divide-y divide-stone-200/70 rounded-xl border border-stone-200/90 bg-white dark:divide-emerald-900/50 dark:border-emerald-900/60 dark:bg-[#11241C]">
                {currentLesson.lineByLineTranslation.map((line, lIdx) => (
                  <div key={lIdx} className="space-y-2 p-4 sm:p-5" dir="rtl">
                    <p className="font-arabic text-xl leading-[2] text-stone-950 dark:text-stone-50">
                      {line.arabicSentence}
                    </p>
                    <p className="font-urdu text-base leading-loose text-stone-700 sm:text-[17px] dark:text-stone-200">
                      {line.urduSentence}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 4: تفصیلی تشریح و نحوی قواعد (شرائط، علت اور مستثنیات) */}
            <section className="mt-8 space-y-4 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    04. Detailed Explanation, Conditions, Reasoning &amp; Exceptions
                  </h2>
                  <ReadAloudButton
                    audioKey={`kafiyah-tashreeh-${currentLesson.id}`}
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
                  تفصیلی تشریح و نحوی قواعد (شرحِ جامی)
                </span>
              </div>

              <div
                dir="rtl"
                className="space-y-5 rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#11241C]"
              >
                <p className="font-urdu text-xs text-stone-500 dark:text-stone-400">
                  {currentLesson.referenceNoteUrdu}
                </p>
                <p className="font-urdu text-base leading-loose text-stone-800 sm:text-[17px] dark:text-stone-200">
                  {currentLesson.tashreehUrdu}
                </p>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                    <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                      شرائط (Conditions)
                    </h3>
                    <ul className="mt-2 list-disc space-y-1.5 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
                      {currentLesson.conditionsUrdu.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                    <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                      مستثنیات (Exceptions)
                    </h3>
                    <ul className="mt-2 list-disc space-y-1.5 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
                      {currentLesson.exceptionsUrdu.map((ex, idx) => (
                        <li key={idx}>{ex}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border-r-2 border-emerald-700 bg-emerald-50/40 px-4 py-3 dark:border-emerald-500 dark:bg-emerald-950/30">
                  <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                    وجہ تسمیہ / علت (Grammatical Reasoning)
                  </h3>
                  <p className="font-urdu mt-1 text-sm leading-loose text-stone-800 dark:text-stone-200">
                    {currentLesson.reasoningUrdu}
                  </p>
                </div>
              </div>
            </section>

            {/* SECTION 5: مرکزی خیال / قاعدہ */}
            <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    05. Central Rule (Markazi Qa&apos;idah)
                  </h2>
                  <ReadAloudButton
                    audioKey={`kafiyah-idea-${currentLesson.id}`}
                    text={currentLesson.centralIdeaUrdu}
                    lang="ur-PK"
                    label="مرکزی قاعدہ سنیں"
                    playingKey={readAloudProp.playingKey}
                    loadingKey={readAloudProp.loadingKey}
                    onToggle={readAloudProp.onToggle}
                  />
                </div>
                <span
                  dir="rtl"
                  className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
                >
                  مرکزی خیال اور بنیادی قاعدہ
                </span>
              </div>

              <div
                dir="rtl"
                className="rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#11241C]"
              >
                <p className="font-urdu text-base leading-loose text-stone-900 sm:text-[17px] dark:text-stone-100">
                  {currentLesson.centralIdeaUrdu}
                </p>
              </div>
            </section>

            {/* SECTION 6: نحوی ترکیب اور عملی مثالیں */}
            <section className="mt-8 space-y-4 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    06. Tarkeeb &amp; Practical Examples (Classical &amp; Modern)
                  </h2>
                  <ReadAloudButton
                    audioKey={`kafiyah-examples-${currentLesson.id}`}
                    text={currentLesson.practicalExamples
                      .map(
                        (ex) =>
                          `${ex.titleUrdu} ۔ قدیم مثال: ${ex.classicalExampleUrdu} ۔ جدید مثال: ${ex.modernExampleUrdu} ۔ ترکیب: ${ex.tarkeebStepsUrdu}`,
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
                  نحوی ترکیب اور عملی مثالیں (قرآنی و جدید)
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
                          قرآنی / کلاسیکی مثال (Classical Example)
                        </div>
                        <p className="font-urdu mt-1.5 text-sm leading-loose text-stone-800 dark:text-stone-200">
                          {ex.classicalExampleUrdu}
                        </p>
                      </div>
                      <div className="rounded-lg border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                        <div className="font-urdu text-xs font-bold text-emerald-900 dark:text-emerald-300">
                          جدید عملی مثال (Modern-Day Example)
                        </div>
                        <p className="font-urdu mt-1.5 text-sm leading-loose text-stone-800 dark:text-stone-200">
                          {ex.modernExampleUrdu}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 rounded-lg border-r-2 border-emerald-700 bg-emerald-50/40 px-4 py-2.5 font-urdu text-xs leading-loose text-stone-800 dark:border-emerald-500 dark:bg-emerald-950/30 dark:text-emerald-100">
                      <strong className="text-emerald-900 dark:text-emerald-300">نحوی ترکیب: </strong>
                      {ex.tarkeebStepsUrdu}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 7: اہم نکات، نتیجہ اور امتحانی توجہ */}
            <section className="mt-8 space-y-4 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    07. Conclusion &amp; Common Exam Traps
                  </h2>
                  <ReadAloudButton
                    audioKey={`kafiyah-natija-${currentLesson.id}`}
                    text={`${currentLesson.conclusionUrdu} ۔ امتحانی توجہ: ${currentLesson.examTrapsUrdu.join(' ۔ ')}`}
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
                  اہم نکات، نتیجہ اور امتحانی توجہ
                </span>
              </div>

              <div
                dir="rtl"
                className="space-y-4 rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#0E2018]"
              >
                <p className="font-urdu text-base leading-loose text-stone-900 dark:text-stone-100">
                  {currentLesson.conclusionUrdu}
                </p>

                <div className="rounded-xl border border-amber-300/80 bg-amber-50/75 p-4 dark:border-amber-800/60 dark:bg-amber-950/30">
                  <div className="mb-2 flex items-center gap-1.5 font-urdu text-sm font-bold text-amber-900 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    <span>عام امتحانی غلطیاں اور توجہ طلب نکات</span>
                  </div>
                  <ul className="list-disc space-y-1.5 pr-5 font-urdu text-sm leading-loose text-amber-950 dark:text-amber-100">
                    {currentLesson.examTrapsUrdu.map((trap, idx) => (
                      <li key={idx}>{trap}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* SECTION 8: COLLAPSIBLE PAST PAPER Q&A INSIDE EVERY LESSON */}
            <section
              aria-label="Past Paper Questions and Answers for this lesson"
              className="mt-8 rounded-xl border border-amber-300/80 bg-white dark:border-amber-800/60 dark:bg-[#11241C]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    08. Past Paper Exam Questions &amp; Answers (Wifaq-ul-Madaris)
                  </h2>
                  <p
                    dir="rtl"
                    className="font-urdu text-base font-bold text-amber-900 dark:text-amber-300"
                  >
                    گزشتہ امتحانی سوالات و جوابات ({currentLessonExamQuestions.length})
                  </p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExamOnlyCurrentDefault(false);
                      setShowExamPanel(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-urdu text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-200"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>مکمل امتحانی بینک</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLessonPastPapers((v) => !v)}
                    aria-expanded={showLessonPastPapers}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-urdu text-xs font-semibold text-stone-700 hover:border-amber-600/50 dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-200"
                  >
                    {showLessonPastPapers ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        <span>چھپائیں</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        <span>دکھائیں</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {showLessonPastPapers && (
                <div
                  dir="rtl"
                  className="space-y-3 border-t border-amber-200/70 p-5 dark:border-amber-800/40"
                >
                  {currentLessonExamQuestions.length === 0 ? (
                    <p className="font-urdu text-sm text-stone-600 dark:text-stone-400">
                      اس سبق کے لیے ابھی کوئی پرچہ سوال درج نہیں۔ آپ ’’مکمل امتحانی بینک‘‘ سے نیا سوال یا سال شامل کر سکتے ہیں۔
                    </p>
                  ) : (
                    currentLessonExamQuestions.map((qItem, idx) => {
                      const isOpen = expandedLessonExamIds.has(qItem.id) || idx === 0;
                      return (
                        <div
                          key={qItem.id}
                          className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4 dark:border-emerald-900/50 dark:bg-[#0B1913]"
                        >
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-urdu text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                              {qItem.paperNoteUrdu || 'اہم امتحانی سوال'}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {qItem.combinedYears.length > 0 ? (
                                qItem.combinedYears.map((yr) => (
                                  <span
                                    key={yr}
                                    className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200"
                                  >
                                    <Calendar className="h-3 w-3" />
                                    <span>وفاق {yr}</span>
                                  </span>
                                ))
                              ) : (
                                <span className="rounded-md bg-stone-200/70 px-2 py-0.5 font-urdu text-[11px] text-stone-700 dark:bg-emerald-950/60 dark:text-stone-300">
                                  اہم امتحانی سوال
                                </span>
                              )}
                            </div>
                          </div>

                          <h3 className="font-urdu text-sm font-bold leading-relaxed text-stone-900 sm:text-[15px] dark:text-stone-100">
                            {qItem.questionUrdu}
                          </h3>

                          {qItem.questionArabic && (
                            <p className="font-arabic mt-1.5 rounded bg-white px-3 py-1.5 text-lg leading-loose text-emerald-950 dark:bg-[#11241C] dark:text-emerald-200">
                              {qItem.questionArabic}
                            </p>
                          )}

                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleLessonExamItem(qItem.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2.5 py-1 font-urdu text-xs font-medium text-stone-700 hover:border-emerald-700/40 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200"
                            >
                              {isOpen ? (
                                <>
                                  <ChevronUp className="h-3 w-3" />
                                  <span>جواب بند کریں</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3 w-3" />
                                  <span>جواب کھولیں</span>
                                </>
                              )}
                            </button>
                          </div>

                          {isOpen && (
                            <div className="mt-2.5 space-y-1.5 rounded-lg border-r-2 border-emerald-700 bg-white px-3.5 py-2.5 font-urdu text-sm leading-loose text-stone-800 dark:border-emerald-500 dark:bg-[#11241C] dark:text-stone-200">
                              <p>
                                <strong className="text-emerald-900 dark:text-emerald-300">جواب: </strong>
                                {qItem.answerSummaryUrdu}
                              </p>
                              {qItem.tarkeebHintUrdu && (
                                <p className="text-xs text-stone-600 dark:text-emerald-200">
                                  <strong className="text-emerald-900 dark:text-emerald-300">
                                    نحوی ترکیب:{' '}
                                  </strong>
                                  {qItem.tarkeebHintUrdu}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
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
                      <tr className="border-b border-stone-200 text-xs text-stone-500 dark:border-emerald-900/50 dark:text-stone-400">
                        <th className="font-urdu px-4 py-2.5 font-semibold">عبارت / کلمہ</th>
                        <th className="font-urdu px-4 py-2.5 font-semibold">نحوی حیثیت</th>
                        <th className="font-urdu px-4 py-2.5 font-semibold">اعرابی کیفیت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
                      {currentLesson.nahviTarkeeb.breakdown.map((row, rIdx) => (
                        <tr key={rIdx}>
                          <td className="font-arabic whitespace-nowrap px-4 py-3 text-xl text-stone-950 dark:text-stone-50">
                            {row.phraseArabic}
                          </td>
                          <td className="font-urdu px-4 py-3 text-sm text-emerald-900 dark:text-emerald-300">
                            {row.roleUrdu}
                          </td>
                          <td className="font-urdu px-4 py-3 text-sm text-stone-700 dark:text-stone-300">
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
                    صرفی تحقیق (مادہ، باب اور وزن)
                  </span>
                </div>

                <div className="overflow-x-auto rounded-lg border border-stone-200/80 bg-white dark:border-emerald-900/50 dark:bg-[#11241C]">
                  <table className="w-full border-collapse text-right" dir="rtl">
                    <thead>
                      <tr className="border-b border-stone-200 text-xs text-stone-500 dark:border-emerald-900/50 dark:text-stone-400">
                        <th className="font-urdu px-3.5 py-2.5 font-semibold">کلمہ</th>
                        <th className="font-urdu px-3.5 py-2.5 font-semibold">مادہ</th>
                        <th className="font-urdu px-3.5 py-2.5 font-semibold">باب</th>
                        <th className="font-urdu px-3.5 py-2.5 font-semibold">وزن</th>
                        <th className="font-urdu px-3.5 py-2.5 font-semibold">صیغہ / نوع</th>
                        <th className="font-urdu px-3.5 py-2.5 font-semibold">وضاحت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
                      {currentLesson.sarfiTahqeeq.words.map((sw, sIdx) => (
                        <tr key={sIdx}>
                          <td className="font-arabic whitespace-nowrap px-3.5 py-3 text-xl text-stone-950 dark:text-stone-50">
                            {sw.wordArabic}
                          </td>
                          <td className="font-arabic whitespace-nowrap px-3.5 py-3 text-base text-emerald-900 dark:text-emerald-300">
                            {sw.root}
                          </td>
                          <td className="font-urdu px-3.5 py-3 text-sm text-stone-700 dark:text-stone-300">
                            {sw.bab}
                          </td>
                          <td className="font-arabic whitespace-nowrap px-3.5 py-3 text-base text-stone-800 dark:text-stone-200">
                            {sw.wazn}
                          </td>
                          <td className="font-urdu px-3.5 py-3 text-sm text-stone-700 dark:text-stone-300">
                            {sw.wordTypeUrdu} · {sw.seeghaUrdu}
                          </td>
                          <td className="font-urdu px-3.5 py-3 text-sm text-stone-600 dark:text-stone-400">
                            {sw.noteUrdu}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Previous / Next Lesson Navigation */}
            <nav
              aria-label="Lesson navigation"
              className="no-print mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/90 pt-6 dark:border-emerald-900/60"
            >
              {prevLesson ? (
                <button
                  type="button"
                  onClick={() => handleSelectLesson(prevLesson.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-left transition-colors hover:border-emerald-700/50 dark:border-emerald-900/70 dark:bg-[#11241C]"
                >
                  <ChevronLeft className="h-4 w-4 text-stone-500" />
                  <div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      Previous · {prevLesson.order}
                    </div>
                    <div className="font-urdu text-sm font-medium text-stone-900 dark:text-stone-100">
                      {prevLesson.titleUrdu}
                    </div>
                  </div>
                </button>
              ) : (
                <div />
              )}

              {nextLesson && (
                <button
                  type="button"
                  onClick={() => handleSelectLesson(nextLesson.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-right transition-colors hover:border-emerald-700/50 dark:border-emerald-900/70 dark:bg-[#11241C]"
                >
                  <div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      Next · {nextLesson.order}
                    </div>
                    <div className="font-urdu text-sm font-medium text-stone-900 dark:text-stone-100">
                      {nextLesson.titleUrdu}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-stone-500" />
                </button>
              )}
            </nav>
          </div>
        )}

        {/* Word Inspector Bar (hidden when Exam Panel is open) */}
        {!showExamPanel && selectedWord && (
          <div className="no-print sticky bottom-0 z-30 border-t border-stone-200/90 bg-white/95 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#0E2018]/95">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-4">
                <span className="font-arabic text-3xl text-stone-950 dark:text-stone-50">
                  {selectedWord.word.arabic}
                </span>
                <div dir="rtl" className="text-right">
                  <div className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300">
                    {selectedWord.word.urduMeaning}
                  </div>
                  <div className="font-urdu text-xs text-stone-500 dark:text-stone-400">
                    {selectedWord.word.wordClassUrdu} · الکافیہ (سبق {selectedWord.lessonOrder})
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ReadAloudButton
                  audioKey={`kafiyah-word-${selectedWord.lessonId}-${selectedWord.word.arabic}`}
                  text={selectedWord.word.arabic}
                  lang="ar-SA"
                  label="لفظ سنیں"
                  playingKey={readAloudProp.playingKey}
                  loadingKey={readAloudProp.loadingKey}
                  onToggle={readAloudProp.onToggle}
                  size="sm"
                />

                {(() => {
                  const id = getWordCardId(selectedWord.lessonId, selectedWord.word.arabic);
                  const saved = reviewIds.has(id);
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        onAddWordToReview({
                          id,
                          arabic: selectedWord.word.arabic,
                          transliteration: '',
                          english: selectedWord.word.wordClassUrdu,
                          urdu: selectedWord.word.urduMeaning,
                          location: `Al-Kafiyah · Lesson ${selectedWord.lessonOrder}`,
                          audioUrl: null,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        saved
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200'
                          : 'bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950'
                      }`}
                    >
                      {saved ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Saved to Review</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add to Review</span>
                        </>
                      )}
                    </button>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => setSelectedWord(null)}
                  aria-label="Close word inspector"
                  className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-emerald-900/40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
