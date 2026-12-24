import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Feather,
  FileText,
  Landmark,
  ListFilter,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { NAFHAT_ARAB_LESSONS, NAFHAT_ARAB_SECTIONS } from '../data/nafhatArabCurriculum';
import {
  NAFHAT_EXAM_QUESTIONS,
  type NafhatExamQuestion,
} from '../data/nafhatArabExamQuestions';
import { NafhatArabExamPanel } from './NafhatArabExamPanel';
import { ReadAloudButton, ReadAloudSettingsBar } from './ReadAloudControls';
import { useReadAloud } from '../hooks/useReadAloud';
import { matchesSearch, normalizeArabicUrdu } from '../utils/arabicSearch';
import type { NafhatLesson, NafhatWordItem, ReviewCard } from '../types/quran';

interface NafhatArabViewProps {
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

const GENRE_LABELS: Record<NafhatLesson['genre'], string> = {
  prose: 'نثر و حکایت',
  poetry: 'منتخب اشعار',
  proverb: 'امثالِ عرب',
  history: 'تاریخی واقعہ',
};

export const NafhatArabView: React.FC<NafhatArabViewProps> = ({
  isDark,
  onToggleTheme,
  reviewCards,
  onAddWordToReview,
}) => {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    NAFHAT_ARAB_LESSONS[0]?.id || 'n-01',
  );
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [onlyPastPapers, setOnlyPastPapers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [showTopSummary, setShowTopSummary] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hidayah_nafhat_show_top_summary');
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
  const [inlineTaggingId, setInlineTaggingId] = useState<string | null>(null);
  const [inlineYearInput, setInlineYearInput] = useState('');

  const [customExamQuestions, setCustomExamQuestions] = useState<NafhatExamQuestion[]>(() => {
    try {
      const saved = localStorage.getItem('hidayah_nafhat_custom_exam_questions');
      return saved ? (JSON.parse(saved) as NafhatExamQuestion[]) : [];
    } catch {
      return [];
    }
  });

  const [customExamYears, setCustomExamYears] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('hidayah_nafhat_custom_exam_years');
      return saved ? (JSON.parse(saved) as Record<string, string[]>) : {};
    } catch {
      return {};
    }
  });

  const [selectedWord, setSelectedWord] = useState<{
    word: NafhatWordItem;
    lessonId: string;
    lessonOrder: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('hidayah_nafhat_show_top_summary', String(showTopSummary));
    } catch {
      // ignore
    }
  }, [showTopSummary]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'hidayah_nafhat_custom_exam_questions',
        JSON.stringify(customExamQuestions),
      );
    } catch {
      // ignore
    }
  }, [customExamQuestions]);

  useEffect(() => {
    try {
      localStorage.setItem('hidayah_nafhat_custom_exam_years', JSON.stringify(customExamYears));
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

  const currentLesson: NafhatLesson = useMemo(
    () => NAFHAT_ARAB_LESSONS.find((l) => l.id === selectedLessonId) || NAFHAT_ARAB_LESSONS[0],
    [selectedLessonId],
  );

  const currentIdx = useMemo(
    () => NAFHAT_ARAB_LESSONS.findIndex((l) => l.id === currentLesson.id),
    [currentLesson.id],
  );
  const prevLesson = currentIdx > 0 ? NAFHAT_ARAB_LESSONS[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < NAFHAT_ARAB_LESSONS.length - 1
      ? NAFHAT_ARAB_LESSONS[currentIdx + 1]
      : null;

  const lessonExamMetaMap = useMemo(() => {
    const map = new Map<string, { count: number; yearCount: number; years: string[] }>();
    for (const q of [...customExamQuestions, ...NAFHAT_EXAM_QUESTIONS]) {
      const existing = map.get(q.relatedLessonId) || { count: 0, yearCount: 0, years: [] };
      const combinedYears = Array.from(new Set([...q.years, ...(customExamYears[q.id] || [])]));
      existing.count += 1;
      if (combinedYears.length > 0) existing.yearCount += 1;
      for (const y of combinedYears) {
        if (!existing.years.includes(y)) existing.years.push(y);
      }
      map.set(q.relatedLessonId, existing);
    }
    return map;
  }, [customExamQuestions, customExamYears]);

  const currentLessonExamQuestions = useMemo(() => {
    const combined: (NafhatExamQuestion & { combinedYears: string[] })[] = [];
    for (const q of [...customExamQuestions, ...NAFHAT_EXAM_QUESTIONS]) {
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
    return NAFHAT_ARAB_LESSONS.filter((lesson) => {
      if (!hasQuery && sectionFilter !== 'all') {
        const sec = NAFHAT_ARAB_SECTIONS.find((s) => s.id === sectionFilter);
        if (sec && !sec.lessonIds.includes(lesson.id)) return false;
      }
      if (!hasQuery && onlyPastPapers) {
        const meta = lessonExamMetaMap.get(lesson.id);
        if (!meta || meta.yearCount === 0) return false;
      }
      if (!hasQuery) return true;
      return matchesSearch(searchQuery, [
        lesson.order,
        lesson.titleArabic,
        lesson.titleUrdu,
        lesson.sectionArabic,
        lesson.sectionUrdu,
        lesson.centralIdeaUrdu,
        lesson.moralLessonUrdu,
        lesson.topSummary.overviewUrdu,
        lesson.topSummary.centralMoralUrdu,
        lesson.arabicText,
        lesson.literalTranslationUrdu,
        lesson.idiomaticTranslationUrdu,
        lesson.historicalContextUrdu,
        ...lesson.words.flatMap((w) => [w.word, w.meaningUrdu, w.root]),
      ]);
    });
  }, [searchQuery, sectionFilter, onlyPastPapers, lessonExamMetaMap]);

  const totalExamCount = NAFHAT_EXAM_QUESTIONS.length + customExamQuestions.length;

  const handleAddCustomQuestion = (q: NafhatExamQuestion) => {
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
    setShowNahvi(false);
    setShowSarfi(false);
    setSelectedWord(null);
    setMobileDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleLessonExamExpand = (id: string) => {
    setExpandedLessonExamIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedWordReviewId = selectedWord
    ? `nafhat-${selectedWord.lessonId}-${selectedWord.word.word}`
    : '';
  const isSelectedWordInReview = selectedWord ? reviewIds.has(selectedWordReviewId) : false;

  const sidebarContent = (
    <div className="flex h-full flex-col gap-3" dir="rtl">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-arabic text-xl font-bold text-emerald-700 dark:text-emerald-300">
              نَفْحَةُ الْعَرَبِ
            </h2>
            <p className="font-urdu text-xs text-[var(--text-muted)]">
              عربی ادب • تمام {NAFHAT_ARAB_LESSONS.length} اسباق (آسان اردو)
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] p-2 text-[var(--text-muted)] hover:text-[var(--text-main)]"
            aria-label="تھیم بدلیں"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setExamOnlyCurrentDefault(false);
            setShowExamPanel(true);
            setMobileDrawerOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-200 hover:bg-amber-500/15 transition-colors"
        >
          <span className="inline-flex items-center gap-1.5 font-urdu text-sm font-semibold">
            <FileText className="h-4 w-4" />
            امتحانی سوالات بینک
          </span>
          <span className="rounded-lg bg-amber-500/20 px-2 py-0.5 text-xs font-bold">
            {totalExamCount}
          </span>
        </button>

        <div className="relative">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="سبق، قصہ، لفظ یا شعر تلاش کریں..."
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] pr-9 pl-9 py-2 font-urdu text-sm text-[var(--text-main)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="تلاش صاف کریں"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSectionFilter('all')}
            className={`rounded-lg px-2.5 py-1 font-urdu text-xs border transition-colors ${
              sectionFilter === 'all'
                ? 'border-emerald-500 bg-emerald-600 text-white'
                : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
            }`}
          >
            سب ({NAFHAT_ARAB_LESSONS.length})
          </button>
          {NAFHAT_ARAB_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSectionFilter(sec.id)}
              className={`rounded-lg px-2 py-1 font-urdu text-[11px] border transition-colors ${
                sectionFilter === sec.id
                  ? 'border-emerald-500 bg-emerald-600 text-white'
                  : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
              }`}
            >
              {sec.shortLabelUrdu}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOnlyPastPapers((v) => !v)}
          className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 font-urdu text-xs transition-colors ${
            onlyPastPapers
              ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold'
              : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          صرف سال ٹیگ شدہ اسباق
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filteredLessons.map((lesson) => {
          const isActive = !showExamPanel && lesson.id === currentLesson.id;
          const meta = lessonExamMetaMap.get(lesson.id);
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => handleSelectLesson(lesson.id)}
              className={`w-full rounded-xl border px-3 py-2.5 text-right transition-all ${
                isActive
                  ? 'border-emerald-500 bg-emerald-500/12 shadow-sm'
                  : 'border-[var(--border-color)] bg-[var(--bg-main)]/60 hover:border-emerald-500/35'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-md bg-emerald-500/15 px-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      {lesson.order}
                    </span>
                    <span className="font-urdu text-sm font-semibold text-[var(--text-main)] truncate">
                      {lesson.titleUrdu}
                    </span>
                  </div>
                  <p className="font-arabic text-xs text-[var(--text-muted)] truncate">
                    {lesson.titleArabic}
                  </p>
                </div>
                {meta && meta.years.length > 0 && (
                  <span className="shrink-0 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                    {meta.years.length} سال
                  </span>
                )}
              </div>
            </button>
          );
        })}
        {filteredLessons.length === 0 && (
          <div className="py-6 text-center space-y-2">
            <p className="font-urdu text-xs text-[var(--text-muted)]">
              کوئی سبق نہیں ملا۔
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSectionFilter('all');
                setOnlyPastPapers(false);
              }}
              className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-urdu text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              تلاش اور فلٹر صاف کریں
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 pb-16 pt-2">
      {/* Mobile Sidebar Button */}
      <div className="mb-3 flex items-center justify-between gap-2 lg:hidden" dir="rtl">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 font-urdu text-sm font-semibold text-[var(--text-main)]"
        >
          <ListFilter className="h-4 w-4 text-emerald-600" />
          فہرست اسباق ({currentLesson.order}/{NAFHAT_ARAB_LESSONS.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setExamOnlyCurrentDefault(false);
            setShowExamPanel((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 font-urdu text-xs font-semibold text-amber-700 dark:text-amber-300"
        >
          <FileText className="h-3.5 w-3.5" />
          امتحانی سوالات ({totalExamCount})
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative mr-auto h-full w-80 max-w-[85vw] bg-[var(--bg-surface)] p-4 shadow-2xl border-l border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="mb-2 inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] px-2.5 py-1 font-urdu text-xs text-[var(--text-muted)]"
            >
              <X className="h-3.5 w-3.5" />
              بند کریں
            </button>
            <div className="h-[calc(100%-2.5rem)]">{sidebarContent}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] gap-5 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block sticky top-20 h-[calc(100vh-6rem)] rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 shadow-sm">
          {sidebarContent}
        </aside>

        {/* Main Content */}
        <main className="space-y-4 min-w-0">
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

          {/* Selected Word Inspector */}
          {!showExamPanel && selectedWord && (
            <div
              className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-[var(--bg-surface)]/95 p-3.5 shadow-lg backdrop-blur"
              dir="rtl"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-arabic text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                  {selectedWord.word.word}
                </span>
                <div className="space-y-0.5">
                  <p className="font-urdu text-sm font-semibold text-[var(--text-main)]">
                    {selectedWord.word.meaningUrdu}
                  </p>
                  <p className="font-urdu text-xs text-[var(--text-muted)]">
                    {selectedWord.word.partOfSpeech}
                    {selectedWord.word.root ? ` • مادہ: ${selectedWord.word.root}` : ''}
                    {` • ${selectedWord.word.formDetailUrdu}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (isSelectedWordInReview) return;
                    onAddWordToReview({
                      id: selectedWordReviewId,
                      arabic: selectedWord.word.word,
                      transliteration: selectedWord.word.root || '',
                      english: `${selectedWord.word.partOfSpeech} · ${selectedWord.word.formDetailUrdu}`,
                      urdu: selectedWord.word.meaningUrdu,
                      location: `نفحۃ العرب — سبق ${selectedWord.lessonOrder}`,
                      audioUrl: null,
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-urdu text-xs font-semibold transition-colors ${
                    isSelectedWordInReview
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {isSelectedWordInReview ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {isSelectedWordInReview ? 'ریویو میں شامل' : 'ریویو میں شامل کریں'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWord(null)}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-main)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {showExamPanel ? (
            <NafhatArabExamPanel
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
            <article className="space-y-4" dir="rtl">
              {/* Lesson Header */}
              <div className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 sm:p-7 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      سبق {currentLesson.order} / {NAFHAT_ARAB_LESSONS.length}
                    </span>
                    <span className="rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] px-2.5 py-1 font-urdu text-xs text-[var(--text-muted)]">
                      {currentLesson.sectionUrdu}
                    </span>
                    <span className="rounded-lg bg-sky-500/10 px-2.5 py-1 font-urdu text-xs font-medium text-sky-700 dark:text-sky-300">
                      {GENRE_LABELS[currentLesson.genre]}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTopSummary((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-urdu text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                    >
                      {showTopSummary ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {showTopSummary ? 'خلاصہ چھپائیں' : 'خلاصہ دکھائیں'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExamOnlyCurrentDefault(true);
                        setShowExamPanel(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 font-urdu text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      امتحانی سوال ({currentLessonExamQuestions.length})
                    </button>
                  </div>
                </div>

                <h1 className="font-urdu text-2xl sm:text-3xl font-bold leading-relaxed text-[var(--text-main)]">
                  {currentLesson.titleUrdu}
                </h1>
                <p className="font-arabic text-xl sm:text-2xl text-emerald-700 dark:text-emerald-300">
                  {currentLesson.titleArabic}
                </p>
              </div>

              {/* Collapsible Top Summary */}
              {showTopSummary && (
                <section className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-[var(--bg-surface)] to-teal-500/5 p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="inline-flex items-center gap-2 font-urdu text-lg font-bold text-emerald-800 dark:text-emerald-200">
                      <Sparkles className="h-4 w-4" />
                      ابتدائی خلاصہ اور مرکزی سبق
                    </h2>
                    <ReadAloudButton
                      audioKey={`n-sum-${currentLesson.id}`}
                      text={`${currentLesson.topSummary.overviewUrdu} ${currentLesson.topSummary.centralMoralUrdu}`}
                      lang="ur-PK"
                      label="سنیں"
                      playingKey={readAloud.playingKey}
                      loadingKey={readAloud.loadingKey}
                      onToggle={readAloud.toggleSpeak}
                    />
                  </div>
                  <p className="font-urdu text-base leading-9 text-[var(--text-main)]">
                    {currentLesson.topSummary.overviewUrdu}
                  </p>
                  <div className="rounded-2xl border border-emerald-500/25 bg-[var(--bg-surface)]/85 p-3.5">
                    <span className="font-urdu text-xs font-bold text-emerald-700 dark:text-emerald-300 block mb-1">
                      اصل پیغام / سبق:
                    </span>
                    <p className="font-urdu text-base font-semibold leading-8 text-[var(--text-main)]">
                      {currentLesson.topSummary.centralMoralUrdu}
                    </p>
                  </div>
                  <ul className="space-y-1.5 pr-5 list-disc font-urdu text-sm sm:text-base leading-8 text-[var(--text-main)]">
                    {currentLesson.topSummary.keyPointsUrdu.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Original Arabic Text + Clickable Vocabulary */}
              <section className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-urdu text-lg font-bold text-[var(--text-main)]">
                    {currentLesson.genre === 'poetry'
                      ? 'اصل عربی اشعار (مکمل اعراب کے ساتھ)'
                      : 'اصل عربی عبارت (مکمل اعراب کے ساتھ)'}
                  </h2>
                  <ReadAloudButton
                    audioKey={`n-ar-${currentLesson.id}`}
                    text={currentLesson.arabicText.replaceAll('۞', '، ')}
                    lang="ar-SA"
                    label="عربی سنیں"
                    playingKey={readAloud.playingKey}
                    loadingKey={readAloud.loadingKey}
                    onToggle={readAloud.toggleSpeak}
                  />
                </div>
                <div
                  className={`font-arabic text-2xl sm:text-3xl leading-[2.35] text-[var(--text-main)] rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] p-4 sm:p-5 whitespace-pre-line ${
                    currentLesson.genre === 'poetry' ? 'text-center' : ''
                  }`}
                >
                  {currentLesson.arabicText}
                </div>

                <div className="space-y-2">
                  <p className="font-urdu text-xs font-bold text-[var(--text-muted)]">
                    مشکل الفاظ، واحد/جمع اور صیغے (تفصیل اور ریویو کے لیے کسی لفظ پر کلک کریں):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {currentLesson.words.map((w, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setSelectedWord({
                            word: w,
                            lessonId: currentLesson.id,
                            lessonOrder: currentLesson.order,
                          })
                        }
                        className={`flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-right transition-colors ${
                          selectedWord?.word.word === w.word &&
                          selectedWord?.lessonId === currentLesson.id
                            ? 'border-emerald-500 bg-emerald-500/15'
                            : 'border-[var(--border-color)] bg-[var(--bg-main)] hover:border-emerald-500/40'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="font-arabic text-lg font-bold text-emerald-700 dark:text-emerald-300">
                            {w.word}
                          </span>
                          <span className="font-urdu text-[11px] text-[var(--text-muted)]">
                            {w.root ? `(${w.root})` : ''}
                          </span>
                        </div>
                        <span className="font-urdu text-sm font-medium text-[var(--text-main)]">
                          {w.meaningUrdu}
                        </span>
                        <span className="font-urdu text-[11px] text-[var(--text-muted)]">
                          {w.formDetailUrdu}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Literal & Idiomatic Translations + Line-by-Line */}
              <section className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
                <h2 className="font-urdu text-lg font-bold text-[var(--text-main)]">
                  لفظی اور بامحاورہ آسان اردو ترجمہ
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4 space-y-1.5">
                    <span className="font-urdu text-xs font-bold text-[var(--text-muted)] block">
                      سلیس لفظی ترجمہ:
                    </span>
                    <p className="font-urdu text-base leading-9 text-[var(--text-main)] whitespace-pre-line">
                      {currentLesson.literalTranslationUrdu}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-1.5">
                    <span className="font-urdu text-xs font-bold text-emerald-700 dark:text-emerald-300 block">
                      بامحاورہ اور روانی والا اردو ترجمہ:
                    </span>
                    <p className="font-urdu text-base leading-9 text-[var(--text-main)] whitespace-pre-line">
                      {currentLesson.idiomaticTranslationUrdu}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <p className="font-urdu text-xs font-bold text-[var(--text-muted)]">
                    سطر بہ سطر (جملہ / شعر بہ شعر):
                  </p>
                  {currentLesson.lineByLineTranslation.map((line, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-3.5 space-y-1.5"
                    >
                      <p className="font-arabic text-xl leading-loose text-emerald-700 dark:text-emerald-300">
                        {line.arabic}
                      </p>
                      <p className="font-urdu text-base leading-9 text-[var(--text-main)]">
                        {line.urdu}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Historical Context & Literary Explanation */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-3xl border border-sky-500/25 bg-sky-500/5 p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="inline-flex items-center gap-2 font-urdu text-lg font-bold text-sky-800 dark:text-sky-200">
                      <Landmark className="h-4 w-4" />
                      تاریخی پس منظر اور تعارف
                    </h2>
                    <ReadAloudButton
                      audioKey={`n-ctx-${currentLesson.id}`}
                      text={currentLesson.historicalContextUrdu}
                      lang="ur-PK"
                      label="سنیں"
                      playingKey={readAloud.playingKey}
                      loadingKey={readAloud.loadingKey}
                      onToggle={readAloud.toggleSpeak}
                    />
                  </div>
                  <p className="font-urdu text-base leading-9 text-[var(--text-main)]">
                    {currentLesson.historicalContextUrdu}
                  </p>
                </div>

                <div className="rounded-3xl border border-violet-500/25 bg-violet-500/5 p-5 space-y-2">
                  <h2 className="inline-flex items-center gap-2 font-urdu text-lg font-bold text-violet-800 dark:text-violet-200">
                    <Feather className="h-4 w-4" />
                    ادبی خوبیاں اور آسان تشریح
                  </h2>
                  <p className="font-urdu text-base leading-9 text-[var(--text-main)]">
                    {currentLesson.literaryExplanationUrdu}
                  </p>
                </div>
              </section>

              {/* Central Idea, Moral Lesson & Exam Traps */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/5 p-5 space-y-2">
                  <h3 className="inline-flex items-center gap-1.5 font-urdu text-base font-bold text-emerald-800 dark:text-emerald-200">
                    <BookMarked className="h-4 w-4" />
                    مرکزی خیال اور اخلاقی سبق
                  </h3>
                  <p className="font-urdu text-base font-semibold leading-8 text-[var(--text-main)]">
                    {currentLesson.centralIdeaUrdu}
                  </p>
                  <p className="font-urdu text-sm sm:text-base leading-8 text-[var(--text-muted)]">
                    {currentLesson.moralLessonUrdu}
                  </p>
                </div>

                <div className="rounded-3xl border border-amber-500/25 bg-amber-500/5 p-5 space-y-2">
                  <h3 className="inline-flex items-center gap-1.5 font-urdu text-base font-bold text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4" />
                    امتحانی نکات اور عام غلطیاں
                  </h3>
                  <ul className="space-y-1.5 pr-5 list-disc font-urdu text-sm sm:text-base leading-8 text-[var(--text-main)]">
                    {currentLesson.examTrapsUrdu.map((trap, i) => (
                      <li key={i}>{trap}</li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* Toggleable Nahvi Tarkeeb & Sarfi Tahqeeq */}
              <section className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNahvi((v) => !v)}
                    className={`rounded-xl border px-4 py-2 font-urdu text-sm font-semibold transition-colors ${
                      showNahvi
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-main)]'
                    }`}
                  >
                    نحوی قواعد اور ترکیب {showNahvi ? 'چھپائیں' : 'دیکھیں'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSarfi((v) => !v)}
                    className={`rounded-xl border px-4 py-2 font-urdu text-sm font-semibold transition-colors ${
                      showSarfi
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-main)]'
                    }`}
                  >
                    صرفی تحقیق {showSarfi ? 'چھپائیں' : 'دیکھیں'}
                  </button>
                </div>

                {showNahvi && (
                  <div className="space-y-2.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4">
                    <p className="font-urdu text-sm font-bold text-emerald-700 dark:text-emerald-300">
                      {currentLesson.nahviTarkeeb.sentenceTypeUrdu}
                    </p>
                    <p className="font-urdu text-sm leading-8 text-[var(--text-main)]">
                      {currentLesson.nahviTarkeeb.summaryUrdu}
                    </p>
                    <p className="font-urdu text-xs sm:text-sm leading-7 text-sky-700 dark:text-sky-300">
                      اہم قاعدہ: {currentLesson.nahviTarkeeb.tarkeebNoteUrdu}
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-right border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--border-color)] font-urdu text-xs text-[var(--text-muted)]">
                            <th className="py-2 px-3">عربی جز</th>
                            <th className="py-2 px-3">نحوی حیثیت</th>
                          </tr>
                        </thead>
                        <tbody>
                          {currentLesson.nahviTarkeeb.breakdown.map((row, idx) => (
                            <tr key={idx} className="border-b border-[var(--border-color)]/60 last:border-0">
                              <td className="py-2 px-3 font-arabic text-lg text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                                {row.token}
                              </td>
                              <td className="py-2 px-3 font-urdu text-sm text-[var(--text-main)]">
                                {row.roleUrdu}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {showSarfi && (
                  <div className="overflow-x-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--border-color)] font-urdu text-xs text-[var(--text-muted)]">
                          <th className="py-2 px-3">لفظ</th>
                          <th className="py-2 px-3">مادہ</th>
                          <th className="py-2 px-3">صیغہ / وزن</th>
                          <th className="py-2 px-3">وضاحت</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentLesson.sarfiTahqeeq.words.map((row, idx) => (
                          <tr key={idx} className="border-b border-[var(--border-color)]/60 last:border-0">
                            <td className="py-2 px-3 font-arabic text-lg text-emerald-700 dark:text-emerald-300">
                              {row.word}
                            </td>
                            <td className="py-2 px-3 font-arabic text-sm text-[var(--text-muted)]">
                              {row.root}
                            </td>
                            <td className="py-2 px-3 font-urdu text-sm text-[var(--text-main)]">
                              {row.formUrdu}
                            </td>
                            <td className="py-2 px-3 font-urdu text-sm text-[var(--text-muted)]">
                              {row.noteUrdu}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Inline Collapsible Past Papers */}
              <section className="rounded-3xl border border-amber-500/30 bg-[var(--bg-surface)] p-5 sm:p-6 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowLessonPastPapers((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-right"
                >
                  <span className="inline-flex items-center gap-2 font-urdu text-lg font-bold text-amber-800 dark:text-amber-200">
                    <FileText className="h-4 w-4" />
                    اس سبق کے امتحانی سوالات اور جوابات ({currentLessonExamQuestions.length})
                  </span>
                  {showLessonPastPapers ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>

                {showLessonPastPapers && (
                  <div className="space-y-2.5 pt-2">
                    {currentLessonExamQuestions.map((q) => {
                      const open = expandedLessonExamIds.has(q.id);
                      return (
                        <div
                          key={q.id}
                          className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {q.combinedYears.length > 0 ? (
                                q.combinedYears.map((y) => (
                                  <span
                                    key={y}
                                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-0.5 font-urdu text-xs font-semibold text-amber-700 dark:text-amber-300"
                                  >
                                    {y}
                                    <button type="button" onClick={() => handleRemoveYearTag(q.id, y)}>
                                      <X className="h-3 w-3" />
                                    </button>
                                  </span>
                                ))
                              ) : (
                                <span className="rounded-lg bg-emerald-500/10 px-2 py-0.5 font-urdu text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                  اہم امتحانی سوال
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setInlineTaggingId((p) => (p === q.id ? null : q.id))}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] px-2 py-0.5 font-urdu text-xs text-[var(--text-muted)]"
                            >
                              <Plus className="h-3 w-3" />
                              سال
                            </button>
                          </div>

                          {inlineTaggingId === q.id && (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={inlineYearInput}
                                onChange={(e) => setInlineYearInput(e.target.value)}
                                placeholder="1445ھ"
                                className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1 font-urdu text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (inlineYearInput.trim()) handleAddYearTag(q.id, inlineYearInput.trim());
                                  setInlineYearInput('');
                                  setInlineTaggingId(null);
                                }}
                                className="rounded-lg bg-amber-600 px-3 py-1 font-urdu text-xs text-white"
                              >
                                محفوظ
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => toggleLessonExamExpand(q.id)}
                            className="flex w-full items-start justify-between gap-2 text-right"
                          >
                            <p className="font-urdu text-base font-semibold leading-8 text-[var(--text-main)]">
                              {q.questionUrdu}
                            </p>
                            {open ? (
                              <ChevronUp className="h-4 w-4 shrink-0 mt-1 text-[var(--text-muted)]" />
                            ) : (
                              <ChevronDown className="h-4 w-4 shrink-0 mt-1 text-[var(--text-muted)]" />
                            )}
                          </button>

                          {open && (
                            <div className="border-t border-[var(--border-color)] pt-2 space-y-1.5">
                              {q.questionArabic && (
                                <p className="font-arabic text-lg text-emerald-700 dark:text-emerald-300 leading-loose">
                                  {q.questionArabic}
                                </p>
                              )}
                              <p className="font-urdu text-sm sm:text-base leading-8 text-[var(--text-main)]">
                                {q.answerSummaryUrdu}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Prev / Next Navigation */}
              <nav className="flex items-center justify-between gap-3 pt-2">
                {prevLesson ? (
                  <button
                    type="button"
                    onClick={() => handleSelectLesson(prevLesson.id)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3 text-right hover:border-emerald-500/40"
                  >
                    <ChevronRight className="h-4 w-4 text-emerald-600 shrink-0" />
                    <div>
                      <span className="block font-urdu text-[11px] text-[var(--text-muted)]">پچھلا سبق</span>
                      <span className="block font-urdu text-sm font-semibold text-[var(--text-main)]">
                        {prevLesson.order}. {prevLesson.titleUrdu}
                      </span>
                    </div>
                  </button>
                ) : (
                  <div />
                )}

                {nextLesson ? (
                  <button
                    type="button"
                    onClick={() => handleSelectLesson(nextLesson.id)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-left hover:bg-emerald-500/20"
                  >
                    <div className="text-right">
                      <span className="block font-urdu text-[11px] text-emerald-700 dark:text-emerald-300">اگلا سبق</span>
                      <span className="block font-urdu text-sm font-semibold text-[var(--text-main)]">
                        {nextLesson.order}. {nextLesson.titleUrdu}
                      </span>
                    </div>
                    <ChevronLeft className="h-4 w-4 text-emerald-600 shrink-0" />
                  </button>
                ) : (
                  <div />
                )}
              </nav>
            </article>
          )}
        </main>
      </div>
    </div>
  );
};
