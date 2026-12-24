import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FileText,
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
import { QUDOORI_CATEGORIES, QUDOORI_CURRICULUM } from '../data/qudooriCurriculum';
import { getChapterSummaryForScope } from '../data/qudooriChapterSummaries';
import { InteractiveQuickCheck } from './InteractiveQuickCheck';
import { QUDOORI_QUICK_CHECKS } from '../data/interactiveQuickChecks';
import {
  findLessonForParagraph,
  generateQudooriLesson,
  getFullMatnForScope,
  getQudooriScopeKey,
  hasPreloadedKitabChunk,
  loadKitabLessons,
  loadQudooriLessons,
  mergeScopeLessonsWithSeed,
  saveQudooriLessons,
} from '../services/qudooriService';
import { QudooriLessonBody } from './QudooriLessonBody';
import { ReadAloudButton, ReadAloudSettingsBar } from './ReadAloudControls';
import { useReadAloud } from '../hooks/useReadAloud';
import { matchesSearch, normalizeArabicUrdu } from '../utils/arabicSearch';
import type {
  QudooriBab,
  QudooriKitab,
  QudooriLesson,
  QudooriWordItem,
  ReviewCard,
} from '../types/quran';

interface MukhtasarQudooriViewProps {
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

export const MukhtasarQudooriView: React.FC<MukhtasarQudooriViewProps> = ({
  isDark,
  onToggleTheme,
  reviewCards,
  onAddWordToReview,
}) => {
  const [selectedKitabId, setSelectedKitabId] = useState<string>('buyu');
  const [selectedBabId, setSelectedBabId] = useState<string | null>(null);
  const [expandedKitabIds, setExpandedKitabIds] = useState<Record<string, boolean>>({
    buyu: true,
  });
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [lessonsByScope, setLessonsByScope] = useState<Record<string, QudooriLesson[]>>(() =>
    loadQudooriLessons(),
  );

  const [showCustomPaste, setShowCustomPaste] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [showNahvi, setShowNahvi] = useState(false);
  const [showSarfi, setShowSarfi] = useState(false);
  const [showChapterSummary, setShowChapterSummary] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hidayah_qudoori_show_chapter_summary');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [loadingKitabChunk, setLoadingKitabChunk] = useState(false);
  const [viewMode, setViewMode] = useState<'full-matn' | 'lessons'>('full-matn');
  const [matnSearch, setMatnSearch] = useState('');
  const [generatingParaIdx, setGeneratingParaIdx] = useState<number | null>(null);
  const [expandedParaIndices, setExpandedParaIndices] = useState<Record<number, boolean>>({
    1: true,
  });
  const [lastRetryTarget, setLastRetryTarget] = useState<{
    customArabic?: string;
    paragraphIndex?: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('hidayah_qudoori_show_chapter_summary', String(showChapterSummary));
    } catch {
      // ignore
    }
  }, [showChapterSummary]);

  const readAloud = useReadAloud();
  const readAloudProp = useMemo(
    () => ({
      playingKey: readAloud.playingKey,
      loadingKey: readAloud.loadingKey,
      onToggle: readAloud.toggleSpeak,
    }),
    [readAloud.playingKey, readAloud.loadingKey, readAloud.toggleSpeak],
  );

  const [selectedWord, setSelectedWord] = useState<{
    word: QudooriWordItem;
    lessonId: string;
    label: string;
  } | null>(null);

  const reviewIds = useMemo(() => new Set(reviewCards.map((c) => c.id)), [reviewCards]);

  const currentKitab: QudooriKitab = useMemo(
    () => QUDOORI_CURRICULUM.find((k) => k.id === selectedKitabId) || QUDOORI_CURRICULUM[0],
    [selectedKitabId],
  );

  const currentBab: QudooriBab | null = useMemo(() => {
    if (!selectedBabId) return null;
    return currentKitab.subChapters.find((b) => b.id === selectedBabId) || null;
  }, [currentKitab, selectedBabId]);

  const currentCategory = useMemo(
    () => QUDOORI_CATEGORIES.find((c) => c.id === currentKitab.categoryId),
    [currentKitab.categoryId],
  );

  const scopeKey = useMemo(
    () => getQudooriScopeKey(currentKitab.id, currentBab?.id ?? null),
    [currentKitab.id, currentBab],
  );

  useEffect(() => {
    let cancelled = false;
    if (!hasPreloadedKitabChunk(currentKitab.id)) {
      setLoadingKitabChunk(false);
      return;
    }
    setLoadingKitabChunk(true);
    loadKitabLessons(currentKitab.id)
      .then((chunkMap) => {
        if (cancelled || !chunkMap || Object.keys(chunkMap).length === 0) return;
        setLessonsByScope((prev) => {
          const next = { ...prev };
          for (const [k, chunkList] of Object.entries(chunkMap)) {
            next[k] = mergeScopeLessonsWithSeed(prev[k] || [], chunkList);
          }
          return next;
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingKitabChunk(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentKitab.id]);

  const chapterSummary = useMemo(
    () => getChapterSummaryForScope(scopeKey),
    [scopeKey],
  );

  const activeLessons = useMemo(
    () => lessonsByScope[scopeKey] || [],
    [lessonsByScope, scopeKey],
  );

  const fullMatnParagraphs = useMemo(() => getFullMatnForScope(scopeKey), [scopeKey]);

  const paragraphLessonPairs = useMemo(() => {
    return fullMatnParagraphs.map((para, idx) => {
      const paragraphIndex = idx + 1;
      const lesson = findLessonForParagraph(activeLessons, para, paragraphIndex);
      return { paragraphIndex, para, lesson };
    });
  }, [fullMatnParagraphs, activeLessons]);

  const matchedLessonCount = useMemo(
    () => paragraphLessonPairs.filter((p) => p.lesson !== null).length,
    [paragraphLessonPairs],
  );

  const allMatchedExpanded = useMemo(() => {
    if (matchedLessonCount === 0) return false;
    return paragraphLessonPairs.every(
      (p) => !p.lesson || !!expandedParaIndices[p.paragraphIndex],
    );
  }, [paragraphLessonPairs, matchedLessonCount, expandedParaIndices]);

  const coverageByScope = useMemo(() => {
    const map: Record<string, { total: number; matched: number; saved: number }> = {};
    for (const kitab of QUDOORI_CURRICULUM) {
      const hasChunk = hasPreloadedKitabChunk(kitab.id);
      const rootKey = getQudooriScopeKey(kitab.id, null);
      const rootMatn = getFullMatnForScope(rootKey);
      const rootLessons = lessonsByScope[rootKey] || [];
      let rootMatched = 0;
      for (let i = 0; i < rootMatn.length; i++) {
        if (findLessonForParagraph(rootLessons, rootMatn[i], i + 1)) rootMatched++;
      }
      if (hasChunk && rootMatched < rootMatn.length && !rootLessons.some((l) => l.paragraphIndex !== undefined)) {
        rootMatched = rootMatn.length;
      }
      map[rootKey] = {
        total: rootMatn.length,
        matched: rootMatched,
        saved: Math.max(rootLessons.length, rootMatched),
      };

      for (const bab of kitab.subChapters) {
        const babKey = getQudooriScopeKey(kitab.id, bab.id);
        const babMatn = getFullMatnForScope(babKey);
        const babLessons = lessonsByScope[babKey] || [];
        let babMatched = 0;
        for (let i = 0; i < babMatn.length; i++) {
          if (findLessonForParagraph(babLessons, babMatn[i], i + 1)) babMatched++;
        }
        if (hasChunk && babMatched < babMatn.length && !babLessons.some((l) => l.paragraphIndex !== undefined)) {
          babMatched = babMatn.length;
        }
        map[babKey] = {
          total: babMatn.length,
          matched: babMatched,
          saved: Math.max(babLessons.length, babMatched),
        };
      }
    }
    return map;
  }, [lessonsByScope]);

  const filteredParagraphPairs = useMemo(() => {
    const hasQuery = normalizeArabicUrdu(matnSearch).length > 0;
    if (!hasQuery) return paragraphLessonPairs;
    return paragraphLessonPairs.filter(({ para, lesson, paragraphIndex }) =>
      matchesSearch(matnSearch, [
        String(paragraphIndex),
        para.text,
        lesson?.titleUrdu,
        lesson?.words.map((w) => w.urduMeaning).join(' '),
      ]),
    );
  }, [paragraphLessonPairs, matnSearch]);

  const filteredCurriculum = useMemo(() => {
    const hasQuery = normalizeArabicUrdu(searchQuery).length > 0;
    return QUDOORI_CURRICULUM.filter((kitab) => {
      if (!hasQuery && activeCategoryFilter !== 'all' && kitab.categoryId !== activeCategoryFilter) {
        return false;
      }
      if (!hasQuery) return true;
      return matchesSearch(searchQuery, [
        kitab.order,
        kitab.titleArabic,
        kitab.titleUrdu,
        kitab.descriptionUrdu,
        ...kitab.subChapters.flatMap((b) => [b.titleArabic, b.titleUrdu, b.descriptionUrdu]),
      ]);
    });
  }, [searchQuery, activeCategoryFilter]);

  const groupedByCategory = useMemo(() => {
    return QUDOORI_CATEGORIES.map((cat) => ({
      category: cat,
      kitabs: filteredCurriculum.filter((k) => k.categoryId === cat.id),
    })).filter((group) => group.kitabs.length > 0);
  }, [filteredCurriculum]);

  const selectChapter = (kitabId: string, babId: string | null) => {
    setSelectedKitabId(kitabId);
    setSelectedBabId(babId);
    setExpandedKitabIds((prev) => ({ ...prev, [kitabId]: true }));
    setMobileDrawerOpen(false);
    setApiError(null);
    setLastRetryTarget(null);
    setValidationError(null);
    setSelectedWord(null);
    setMatnSearch('');
    setExpandedParaIndices({ 1: true });
    readAloud.stop();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleExpandKitab = (kitabId: string) => {
    setExpandedKitabIds((prev) => ({ ...prev, [kitabId]: !prev[kitabId] }));
  };

  const handleGenerate = async (customArabic?: string, paragraphIndex?: number) => {
    const trimmed = (customArabic ?? '').trim();
    if (customArabic !== undefined && paragraphIndex === undefined) {
      if (!trimmed) {
        setValidationError('براہِ کرم تجزیے کے لیے عربی عبارت درج کریں۔');
        return;
      }
      if (trimmed.length > MAX_CHARS) {
        setValidationError(`عبارت ${MAX_CHARS} حروف سے زیادہ ہے۔ براہِ کرم مختصر اقتباس درج کریں۔`);
        return;
      }
    }

    setValidationError(null);
    setApiError(null);
    setLastRetryTarget({ customArabic, paragraphIndex });
    if (paragraphIndex !== undefined) {
      setGeneratingParaIdx(paragraphIndex);
    } else {
      setLoading(true);
    }
    try {
      const lesson = await generateQudooriLesson({
        kitab: currentKitab,
        bab: currentBab,
        arabicText: trimmed || undefined,
        paragraphIndex,
      });

      setLessonsByScope((prev) => {
        const existing = prev[scopeKey] || [];
        const filtered =
          paragraphIndex !== undefined
            ? existing.filter((l) => l.paragraphIndex !== paragraphIndex)
            : existing;
        const next = {
          ...prev,
          [scopeKey]: [lesson, ...filtered],
        };
        saveQudooriLessons(next);
        return next;
      });
      setLastRetryTarget(null);

      if (paragraphIndex !== undefined) {
        setExpandedParaIndices((prev) => ({ ...prev, [paragraphIndex]: true }));
      } else if (customArabic !== undefined) {
        setCustomDraft('');
        setShowCustomPaste(false);
        setViewMode('lessons');
      }
    } catch (err: unknown) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'سبق تیار کرنے میں خرابی پیش آئی۔ براہِ کرم دوبارہ کوشش کریں۔',
      );
    } finally {
      setLoading(false);
      setGeneratingParaIdx(null);
    }
  };

  const handleToggleExpandAll = () => {
    if (allMatchedExpanded) {
      setExpandedParaIndices({});
      return;
    }
    const next: Record<number, boolean> = {};
    for (const pair of paragraphLessonPairs) {
      if (pair.lesson) next[pair.paragraphIndex] = true;
    }
    setExpandedParaIndices(next);
  };

  const handleDeleteLesson = (lessonId: string) => {
    setLessonsByScope((prev) => {
      const remaining = (prev[scopeKey] || []).filter((l) => l.id !== lessonId);
      const next = { ...prev, [scopeKey]: remaining };
      saveQudooriLessons(next);
      return next;
    });
    if (selectedWord?.lessonId === lessonId) {
      setSelectedWord(null);
    }
  };

  const handleExportCsv = () => {
    if (activeLessons.length === 0) return;
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [['کتاب / باب', 'عربی لفظ', 'اردو معنی', 'صرفی / فقہی اشارہ'].join(',')];
    for (const lesson of activeLessons) {
      for (const w of lesson.words) {
        rows.push(
          [esc(lesson.titleUrdu), esc(w.arabic), esc(w.urduMeaning), esc(w.noteUrdu)].join(','),
        );
      }
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mukhtasar-al-qudoori-${scopeKey.replace('::', '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getWordCardId = (lessonId: string, arabic: string) => `qudoori:${lessonId}:${arabic}`;

  const getScopeCoverage = (kitabId: string, babId: string | null) =>
    coverageByScope[getQudooriScopeKey(kitabId, babId)] || { total: 0, matched: 0, saved: 0 };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-stone-200/90 px-4 py-3.5 dark:border-emerald-900/60">
        <div className="min-w-0">
          <h2 className="font-urdu text-base font-bold text-stone-900 dark:text-stone-100">
            مختصر القدوری — فہرستِ کتب
          </h2>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Ibadat to Faraid · {QUDOORI_CURRICULUM.length} Books
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="Close curriculum menu"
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
            placeholder="Search Kitab or Bab / تلاش کریں"
            aria-label="Search Mukhtasar al-Qudoori curriculum"
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveCategoryFilter('all')}
            className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeCategoryFilter === 'all'
                ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                : 'bg-stone-200/60 text-stone-700 hover:bg-stone-200 dark:bg-emerald-950/60 dark:text-stone-300'
            }`}
          >
            All ({QUDOORI_CURRICULUM.length})
          </button>
          {QUDOORI_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategoryFilter(cat.id)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeCategoryFilter === cat.id
                  ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                  : 'bg-stone-200/60 text-stone-700 hover:bg-stone-200 dark:bg-emerald-950/60 dark:text-stone-300'
              }`}
            >
              <span className="font-urdu">{cat.order === '01' ? 'معاملات' : cat.order === '02' ? 'مناکحات' : cat.order === '03' ? 'جنایات و قضا' : 'وصایا و میراث'}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="scholar-scroll flex-1 overflow-y-auto px-2 py-2.5">
        {groupedByCategory.length === 0 ? (
          <div className="px-3 py-6 text-center space-y-2">
            <p className="font-urdu text-xs text-stone-500 dark:text-stone-400">
              کوئی کتاب یا باب نہیں ملا۔
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategoryFilter('all');
              }}
              className="rounded-md border border-emerald-700/30 bg-emerald-50 px-3 py-1 font-urdu text-xs font-semibold text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              تلاش اور فلٹر صاف کریں
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedByCategory.map(({ category, kitabs }) => (
              <div key={category.id}>
                <div className="mb-1.5 flex items-baseline justify-between px-2.5">
                  <span className="text-[10px] font-semibold tracking-wide text-stone-500 dark:text-stone-400">
                    {category.titleEnglish}
                  </span>
                  <span dir="rtl" className="font-urdu text-[11px] font-semibold text-emerald-900 dark:text-emerald-300">
                    {category.titleUrdu}
                  </span>
                </div>

                <ul className="space-y-0.5">
                  {kitabs.map((kitab) => {
                    const isKitabActive = kitab.id === currentKitab.id && currentBab === null;
                    const isExpanded = !!expandedKitabIds[kitab.id] || searchQuery.trim().length > 0;
                    const hasSub = kitab.subChapters.length > 0;
                    const rootCov = getScopeCoverage(kitab.id, null);
                    const rootComplete = rootCov.total > 0 && rootCov.matched === rootCov.total;

                    return (
                      <li key={kitab.id}>
                        <div className="flex items-stretch gap-0.5">
                          {hasSub && (
                            <button
                              type="button"
                              onClick={() => toggleExpandKitab(kitab.id)}
                              aria-label={isExpanded ? 'Collapse sub-chapters' : 'Expand sub-chapters'}
                              className="flex w-6 shrink-0 items-center justify-center rounded-md text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 dark:hover:bg-emerald-900/40 dark:hover:text-stone-200"
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronLeft className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => selectChapter(kitab.id, null)}
                            className={`flex flex-1 min-w-0 items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                              !hasSub ? 'ml-6' : ''
                            } ${
                              isKitabActive
                                ? 'bg-emerald-900 text-white dark:bg-emerald-500/20 dark:text-emerald-200'
                                : 'text-stone-700 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-emerald-900/35'
                            }`}
                          >
                            <span
                              className={`font-mono-tabular mt-0.5 w-5 shrink-0 text-[10px] ${
                                isKitabActive
                                  ? 'text-emerald-200 dark:text-emerald-300'
                                  : 'text-stone-400 dark:text-stone-500'
                              }`}
                            >
                              {kitab.order}
                            </span>

                            <div className="min-w-0 flex-1 text-right" dir="rtl">
                              <div
                                className={`font-arabic text-[15px] leading-snug ${
                                  isKitabActive
                                    ? 'text-white dark:text-emerald-100'
                                    : 'text-stone-900 dark:text-stone-100'
                                }`}
                              >
                                {kitab.titleArabic}
                              </div>
                              <div
                                className={`font-urdu text-[11px] truncate ${
                                  isKitabActive
                                    ? 'text-emerald-100/90 dark:text-emerald-300/85'
                                    : 'text-stone-500 dark:text-stone-400'
                                }`}
                              >
                                {kitab.titleUrdu}
                              </div>
                              <div
                                className={`font-mono-tabular text-[10px] ${
                                  isKitabActive
                                    ? 'text-emerald-200'
                                    : 'text-emerald-800 dark:text-emerald-400'
                                }`}
                              >
                                {rootComplete
                                  ? `${rootCov.matched}/${rootCov.total} تیار ✓`
                                  : `${rootCov.total} فقرات${rootCov.matched > 0 ? ` · ${rootCov.matched}/${rootCov.total} تیار` : rootCov.saved > 0 ? ` · ${rootCov.saved} lesson` : ''}`}
                              </div>
                            </div>
                          </button>
                        </div>

                        {hasSub && isExpanded && (
                          <ul className="mr-1 ml-7 mt-0.5 space-y-0.5 border-l border-stone-200/90 pl-2 dark:border-emerald-900/60">
                            {kitab.subChapters.map((bab) => {
                              const isBabActive =
                                kitab.id === currentKitab.id && currentBab?.id === bab.id;
                              const babCov = getScopeCoverage(kitab.id, bab.id);
                              const babComplete = babCov.total > 0 && babCov.matched === babCov.total;
                              return (
                                <li key={bab.id}>
                                  <button
                                    type="button"
                                    onClick={() => selectChapter(kitab.id, bab.id)}
                                    className={`w-full rounded-md px-2.5 py-1.5 text-right transition-colors ${
                                      isBabActive
                                        ? 'bg-emerald-900 text-white dark:bg-emerald-500/20 dark:text-emerald-200'
                                        : 'text-stone-600 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-emerald-900/35'
                                    }`}
                                    dir="rtl"
                                  >
                                    <div className="font-arabic text-sm leading-snug">
                                      {bab.titleArabic}
                                    </div>
                                    <div
                                      className={`font-urdu text-[10px] ${
                                        isBabActive
                                          ? 'text-emerald-100/90 dark:text-emerald-300/85'
                                          : 'text-stone-500 dark:text-stone-400'
                                      }`}
                                    >
                                      {bab.titleUrdu} ·{' '}
                                      <span className="font-mono-tabular">
                                        {babComplete
                                          ? `${babCov.matched}/${babCov.total} تیار ✓`
                                          : `${babCov.total} فقرات${babCov.saved > 0 ? ` · ${babCov.saved} saved` : ''}`}
                                      </span>
                                    </div>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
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
                <span>Menu ({currentKitab.order})</span>
              </button>

              <span className="text-xs text-stone-500 dark:text-stone-400">
                <span className="font-mono-tabular">Book {currentKitab.order}</span>
                {currentCategory && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-urdu">{currentCategory.titleUrdu}</span>
                  </>
                )}
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>No Ibadat Scope</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCustomPaste((v) => !v);
                  setValidationError(null);
                }}
                aria-pressed={showCustomPaste}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  showCustomPaste
                    ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Paste Matn</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={activeLessons.length === 0}
                title="Download lesson vocabulary as CSV"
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

              {/* Chapter Summary, Nahvi Tarkeeb, Sarfi Tahqeeq & Day/Night Mode Group */}
              <div className="flex flex-wrap items-center gap-1.5 border-l border-stone-200 pl-2 dark:border-emerald-900/70">
                <button
                  type="button"
                  onClick={() => setShowChapterSummary((v) => !v)}
                  aria-pressed={showChapterSummary}
                  title="مجموعی خلاصہِ باب دکھائیں یا چھپائیں"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    showChapterSummary
                      ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200'
                  }`}
                >
                  {showChapterSummary ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                  <span className="font-urdu">خلاصہِ باب</span>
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

        {/* Reading & Lesson Content */}
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Header */}
          <header className="mb-8 border-b border-stone-200/90 pb-6 dark:border-emerald-900/60">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="text-left">
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>Mukhtasar al-Qudoori</span>
                  <span aria-hidden="true">·</span>
                  <span>Al-Lubab &amp; Al-Jawharah</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    Book {currentKitab.order}
                    {currentBab ? ` / ${currentBab.titleUrdu}` : ''}
                  </span>
                </div>
                <h1
                  className="font-urdu text-2xl font-bold text-stone-900 dark:text-stone-100 sm:text-3xl"
                  dir="rtl"
                >
                  {currentBab ? currentBab.titleUrdu : currentKitab.titleUrdu}
                </h1>
              </div>

              <p className="font-arabic text-2xl text-emerald-900 dark:text-emerald-300 sm:text-3xl">
                {currentBab ? currentBab.titleArabic : currentKitab.titleArabic}
              </p>
            </div>
            <p className="font-urdu mt-3 text-sm text-stone-600 dark:text-stone-300" dir="rtl">
              {currentBab ? currentBab.descriptionUrdu : currentKitab.descriptionUrdu}
            </p>

            {/* Quick Sub-Chapter Jump Bar if Kitab has Abwab */}
            {currentKitab.subChapters.length > 0 && (
              <div className="no-print mt-5 flex flex-wrap items-center gap-1.5">
                {(() => {
                  const rootCov = getScopeCoverage(currentKitab.id, null);
                  const rootComplete = rootCov.total > 0 && rootCov.matched === rootCov.total;
                  return (
                    <button
                      type="button"
                      onClick={() => selectChapter(currentKitab.id, null)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-urdu transition-colors whitespace-nowrap shrink-0 ${
                        currentBab === null
                          ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200'
                      }`}
                    >
                      ابتدائی درس ({rootCov.total}){rootComplete ? ' ✓' : ''}
                    </button>
                  );
                })()}
                {currentKitab.subChapters.map((bab) => {
                  const babCov = getScopeCoverage(currentKitab.id, bab.id);
                  const babComplete = babCov.total > 0 && babCov.matched === babCov.total;
                  return (
                    <button
                      key={bab.id}
                      type="button"
                      onClick={() => selectChapter(currentKitab.id, bab.id)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-urdu transition-colors whitespace-nowrap shrink-0 ${
                        currentBab?.id === bab.id
                          ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200'
                      }`}
                    >
                      {bab.titleUrdu} ({babCov.total}){babComplete ? ' ✓' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Primary View Mode Tabs: Full Unabridged Matn vs Saved 5-Part Lessons */}
            <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/70 pt-4 dark:border-emerald-900/50">
              <div className="inline-flex rounded-lg border border-stone-200 bg-stone-100/80 p-1 dark:border-emerald-900/70 dark:bg-[#0D1E17]">
                <button
                  type="button"
                  onClick={() => setViewMode('full-matn')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === 'full-matn'
                      ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
                  }`}
                >
                  <span className="font-urdu">مکمل متن (بلا حذف)</span>
                  <span className="font-mono-tabular opacity-80">
                    {fullMatnParagraphs.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('lessons')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === 'lessons'
                      ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
                  }`}
                >
                  <span className="font-urdu">تیار شدہ اسباق</span>
                  <span className="font-mono-tabular opacity-80">{activeLessons.length}</span>
                </button>
              </div>

              {fullMatnParagraphs.length > 0 && (
                <p className="font-urdu text-xs text-stone-500 dark:text-stone-400" dir="rtl">
                  طبع دار الكتب العلمية (ص {fullMatnParagraphs[0].page}
                  {fullMatnParagraphs[fullMatnParagraphs.length - 1].pageEnd >
                  fullMatnParagraphs[0].page
                    ? `–${fullMatnParagraphs[fullMatnParagraphs.length - 1].pageEnd}`
                    : ''}
                  ) · <span className="font-mono-tabular">{matchedLessonCount}</span> /{' '}
                  <span className="font-mono-tabular">{fullMatnParagraphs.length}</span> فقرات کے اسباق تیار
                </p>
              )}
            </div>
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

          {/* Chapter-Level Summary / Overview with Show / Hide Layout Toggle */}
          {chapterSummary && (
            <section
              aria-label="Chapter Summary and Mandatory Rules"
              className="mb-8 rounded-xl border border-stone-200/90 bg-white dark:border-emerald-900/60 dark:bg-[#11241C]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-left">
                    <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                      Chapter Overview &amp; Mandatory Rules
                    </h2>
                    <p
                      dir="rtl"
                      className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
                    >
                      {chapterSummary.titleUrdu}
                    </p>
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  {showChapterSummary && (
                    <ReadAloudButton
                      audioKey={`qudoori-chapter-summary-${scopeKey}`}
                      text={[
                        chapterSummary.overviewUrdu,
                        chapterSummary.centralThemeUrdu,
                        ...chapterSummary.mandatoryRulesUrdu,
                        ...chapterSummary.essentialTakeawaysUrdu,
                      ].join(' ۔ ')}
                      lang="ur-PK"
                      label="خلاصہ سنیں"
                      playingKey={readAloud.playingKey}
                      loadingKey={readAloud.loadingKey}
                      onToggle={readAloud.toggleSpeak}
                      size="sm"
                      title="اس باب کا مجموعی خلاصہ مردانہ آواز میں سنیں"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setShowChapterSummary((v) => !v)}
                    aria-expanded={showChapterSummary}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-urdu text-xs font-semibold text-stone-700 transition-colors hover:border-emerald-700/50 hover:text-emerald-900 dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-200 dark:hover:text-emerald-300 whitespace-nowrap shrink-0"
                  >
                    {showChapterSummary ? (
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

              {showChapterSummary && (
                <div
                  dir="rtl"
                  className="space-y-6 border-t border-stone-200/70 px-5 py-5 sm:px-6 sm:py-6 dark:border-emerald-900/50"
                >
                  <div className="space-y-2">
                    <h3 className="font-urdu text-xs font-bold text-stone-500 dark:text-stone-400">
                      مجموعی تعارف اور دائرۂ کار
                    </h3>
                    <p className="font-urdu text-base leading-loose text-stone-800 dark:text-stone-200">
                      {chapterSummary.overviewUrdu}
                    </p>
                  </div>

                  <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4 sm:p-5 dark:border-emerald-900/50 dark:bg-[#0B1913]">
                    <h3 className="font-urdu text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      مرکزی خیال (اس باب کی بنیادی روح)
                    </h3>
                    <p className="font-urdu mt-1.5 text-sm sm:text-base leading-loose text-stone-900 dark:text-stone-100">
                      {chapterSummary.centralThemeUrdu}
                    </p>
                  </div>

                  <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
                    <div className="space-y-2.5 border-t border-stone-200/70 pt-4 lg:border-t-0 lg:pt-0 dark:border-emerald-900/50">
                      <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                        لازمی قواعد و شرائط
                      </h3>
                      <ul className="list-disc space-y-2 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
                        {chapterSummary.mandatoryRulesUrdu.map((rule, idx) => (
                          <li key={idx}>{rule}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2.5 border-t border-stone-200/70 pt-4 lg:border-t-0 lg:border-r lg:pr-5 lg:pt-0 dark:border-emerald-900/50">
                      <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                        اہم فقہی تصورات و اصطلاحات
                      </h3>
                      <ul className="list-disc space-y-2 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
                        {chapterSummary.coreConceptsUrdu.map((concept, idx) => (
                          <li key={idx}>{concept}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2.5 border-t border-stone-200/70 pt-4 lg:border-t-0 lg:border-r lg:pr-5 lg:pt-0 dark:border-emerald-900/50">
                      <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
                        امتحانی نکات اور عملی نتیجہ
                      </h3>
                      <ul className="list-disc space-y-2 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
                        {chapterSummary.essentialTakeawaysUrdu.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {chapterSummary && (
            <div className="no-print mb-7">
              <InteractiveQuickCheck
                storageKey="hidayah_qudoori_understood_scopes"
                itemId={scopeKey}
                totalItems={QUDOORI_CURRICULUM.length}
                itemLabelUrdu="ابواب و کتب مکمل"
                flashcardQuestionUrdu={`’’${chapterSummary.titleUrdu}‘‘ کا سب سے اہم خلاصہ اور مرکزی اصول کیا ہے؟`}
                flashcardAnswerUrdu={chapterSummary.centralThemeUrdu}
                questions={QUDOORI_QUICK_CHECKS[scopeKey] || []}
              />
            </div>
          )}

          {loadingKitabChunk && (
            <div className="mb-6 flex items-center justify-center gap-2 rounded-xl border border-stone-200/90 bg-white px-4 py-3 text-xs text-stone-600 dark:border-emerald-900/60 dark:bg-[#11241C] dark:text-stone-300">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-800 dark:text-emerald-400" />
              <span className="font-urdu">اس کتاب کے تمام مکمل اسباق لوڈ ہو رہے ہیں...</span>
            </div>
          )}

          {/* Optional Custom Arabic Matn Paste Box */}
          {showCustomPaste && (
            <section
              aria-label="Paste custom Arabic matn from Mukhtasar al-Qudoori"
              className="no-print mb-9 rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#11241C]"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="qudoori-arabic-input"
                  className="font-urdu text-base font-semibold text-stone-900 dark:text-stone-100"
                  dir="rtl"
                >
                  مختصر القدوری کی عربی عبارت یہاں چسپاں کریں
                </label>
                <button
                  type="button"
                  onClick={() => setShowCustomPaste(false)}
                  className="text-xs font-medium text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200"
                >
                  Hide
                </button>
              </div>

              <textarea
                id="qudoori-arabic-input"
                dir="rtl"
                rows={4}
                value={customDraft}
                onChange={(e) => {
                  setCustomDraft(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="مختصر القدوری کے اس باب کی کوئی بھی عربی عبارت یہاں چسپاں کریں تاکہ اس کا 5 حصوں پر مشتمل درس تیار ہو..."
                className="font-arabic w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-4 py-3 text-xl text-stone-950 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#0B1913] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
              />

              {validationError && (
                <p className="font-urdu mt-2 text-xs font-medium text-red-700 dark:text-red-300" dir="rtl">
                  {validationError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                  {customDraft.length} / {MAX_CHARS} chars
                </span>
                <div className="flex items-center gap-2">
                  {customDraft && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomDraft('');
                        setValidationError(null);
                      }}
                      className="rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-emerald-900/70 dark:text-stone-300"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleGenerate(customDraft)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 whitespace-nowrap shrink-0"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>درس تیار ہو رہا ہے...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Analyze Matn · درس بنائیں</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Error Banner */}
          {apiError && (
            <div className="no-print mb-8 rounded-xl border border-red-200 bg-red-50/70 p-5 text-center dark:border-red-900/50 dark:bg-red-950/20">
              <p className="font-urdu text-sm font-medium text-red-800 dark:text-red-300" dir="rtl">
                {apiError}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {lastRetryTarget && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleGenerate(lastRetryTarget.customArabic, lastRetryTarget.paragraphIndex)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setApiError(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-1.5 text-xs font-medium text-red-800 hover:bg-red-50 dark:border-red-800 dark:bg-transparent dark:text-red-300"
                >
                  <span>Close</span>
                </button>
              </div>
            </div>
          )}

          {/* MODE 1: COMPLETE UNABRIDGED MATN (ZERO SKIPPED PARAGRAPHS) */}
          {viewMode === 'full-matn' && (
            <section className="space-y-5" aria-label="Complete unabridged Arabic matn">
              {(fullMatnParagraphs.length > 5 || matchedLessonCount > 0) && (
                <div className="no-print flex flex-wrap items-center justify-between gap-3">
                  {fullMatnParagraphs.length > 5 ? (
                    <div className="relative flex-1 min-w-[220px] max-w-md">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input
                        type="search"
                        value={matnSearch}
                        onChange={(e) => setMatnSearch(e.target.value)}
                        placeholder="Search Arabic text or paragraph #..."
                        className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100"
                      />
                    </div>
                  ) : (
                    <span className="font-urdu text-xs text-stone-500 dark:text-stone-400" dir="rtl">
                      {matchedLessonCount === fullMatnParagraphs.length && fullMatnParagraphs.length > 0
                        ? `اس باب کے تمام ${matchedLessonCount} اسباق فوری مطالعے کے لیے تیار ہیں۔`
                        : 'ہر فقرے کے نیچے کلک کر کے پورا 5 حصوں کا اردو درس کھولیں۔'}
                    </span>
                  )}

                  {matchedLessonCount > 0 && (
                    <button
                      type="button"
                      onClick={handleToggleExpandAll}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 font-urdu text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        allMatchedExpanded
                          ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                          : 'border-emerald-800/30 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>
                        {allMatchedExpanded
                          ? 'تمام اسباق بند کریں'
                          : `تمام تیار شدہ اسباق کھولیں (${matchedLessonCount})`}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {filteredParagraphPairs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300 bg-white/60 p-10 text-center font-urdu text-sm text-stone-500 dark:border-emerald-900/70 dark:bg-[#11241C]/50 dark:text-stone-400">
                  کوئی فقرہ تلاش کے مطابق نہیں ملا۔
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredParagraphPairs.map(({ paragraphIndex, para, lesson }) => {
                    const isExpanded = !!expandedParaIndices[paragraphIndex];
                    const isGeneratingThis = generatingParaIdx === paragraphIndex;
                    const pageLabel =
                      para.pageEnd && para.pageEnd !== para.page
                        ? `ص ${para.page}–${para.pageEnd}`
                        : `ص ${para.page}`;
                    const nextPair = paragraphLessonPairs[paragraphIndex]; // 0-based index of paragraphIndex+1

                    return (
                      <article
                        key={`${scopeKey}-para-${paragraphIndex}`}
                        id={`matn-para-${paragraphIndex}`}
                        className="scroll-mt-32 rounded-xl border border-stone-200/90 bg-white transition-colors dark:border-emerald-900/60 dark:bg-[#11241C]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/70 px-4 py-2.5 sm:px-5 dark:border-emerald-900/50">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                            <span className="font-mono-tabular font-semibold text-emerald-900 dark:text-emerald-300">
                              فقرہ {paragraphIndex} / {fullMatnParagraphs.length}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-urdu">{pageLabel}</span>
                            {lesson && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-medium text-emerald-800 dark:text-emerald-400">
                                  <Check className="h-3.5 w-3.5" />
                                  <span>سبق تیار</span>
                                </span>
                              </>
                            )}
                          </div>

                          <div className="no-print flex flex-wrap items-center gap-2">
                            <ReadAloudButton
                              audioKey={`qudoori-para-${scopeKey}-${paragraphIndex}`}
                              text={lesson ? lesson.arabicText : para.text}
                              lang="ar-SA"
                              label="سنیں"
                              playingKey={readAloud.playingKey}
                              loadingKey={readAloud.loadingKey}
                              onToggle={readAloud.toggleSpeak}
                              size="sm"
                              title="یہ عربی فقرہ مردانہ آواز میں سنیں"
                            />
                            {lesson ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedParaIndices((prev) => ({
                                    ...prev,
                                    [paragraphIndex]: !prev[paragraphIndex],
                                  }))
                                }
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-urdu text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                  isExpanded
                                    ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                                    : 'border-emerald-800/30 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                                }`}
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                <span>{isExpanded ? 'درس چھپائیں' : 'مکمل درس دیکھیں'}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isGeneratingThis || generatingParaIdx !== null}
                                onClick={() => void handleGenerate(para.text, paragraphIndex)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-1.5 font-urdu text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 whitespace-nowrap shrink-0"
                              >
                                {isGeneratingThis ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    <span>درس تیار ہو رہا ہے...</span>
                                  </>
                                ) : (
                                  <>
                                    <Send className="h-3.5 w-3.5" />
                                    <span>اس فقرے کا مکمل درس بنائیں</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Verbatim Unabridged Paragraph (With Full Diacritics when lesson available) */}
                        <div className="p-5 sm:p-6">
                          <p
                            dir="rtl"
                            className="font-arabic text-2xl sm:text-[26px] leading-[2.15] text-stone-950 dark:text-stone-50"
                          >
                            {lesson ? lesson.arabicText : para.text}
                          </p>
                        </div>

                        {/* Inline Full Lesson */}
                        {lesson && isExpanded && (
                          <div className="border-t border-stone-200/80 bg-[#FAF9F6] p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#0B1913]">
                            <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-2">
                              <span
                                dir="rtl"
                                className="font-urdu text-xs font-semibold text-emerald-900 dark:text-emerald-300"
                              >
                                فقرہ {paragraphIndex} کا مکمل مفصل درس ({lesson.words.length} کلمات)
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isGeneratingThis || generatingParaIdx !== null}
                                  onClick={() => void handleGenerate(para.text, paragraphIndex)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200 whitespace-nowrap shrink-0"
                                >
                                  <RefreshCw className={`h-3 w-3 ${isGeneratingThis ? 'animate-spin' : ''}`} />
                                  <span>دوبارہ مکمل درس بنائیں</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLesson(lesson.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-500 hover:border-red-200 hover:text-red-700 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-400"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </div>

                            <QudooriLessonBody
                              lesson={lesson}
                              label={currentBab ? currentBab.titleUrdu : currentKitab.titleUrdu}
                              showNahvi={showNahvi}
                              showSarfi={showSarfi}
                              reviewIds={reviewIds}
                              selectedWord={selectedWord}
                              getWordCardId={getWordCardId}
                              onSelectWord={setSelectedWord}
                              readAloud={readAloudProp}
                            />

                            {nextPair && (
                              <div className="no-print mt-8 flex justify-end border-t border-stone-200/70 pt-4 dark:border-emerald-900/50">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const el = document.getElementById(
                                      `matn-para-${nextPair.paragraphIndex}`,
                                    );
                                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-800/30 bg-white px-4 py-2 font-urdu text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-[#11241C] dark:text-emerald-300"
                                >
                                  <span>اگلا فقرہ ({nextPair.paragraphIndex}) دیکھیں</span>
                                  <ChevronLeft className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* MODE 2: SAVED 5-PART LESSONS LIBRARY */}
          {viewMode === 'lessons' && (
            <>
              {/* Loading State */}
              {loading && activeLessons.length === 0 && (
                <div className="rounded-xl border border-stone-200/90 bg-white px-6 py-14 text-center dark:border-emerald-900/60 dark:bg-[#11241C]">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-emerald-800 dark:text-emerald-400" />
                  <p
                    className="font-urdu mt-4 text-base font-semibold text-stone-900 dark:text-stone-100"
                    dir="rtl"
                  >
                    اللباب، الجوهرة النيرة اور الهداية کی روشنی میں درس تیار کیا جا رہا ہے...
                  </p>
                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    Preparing 5-part Urdu lesson with word-by-word meanings &amp; grammar tables
                  </p>
                </div>
              )}

              {/* Empty State with One-Click Generate CTA */}
              {activeLessons.length === 0 && !loading && (
                <div className="rounded-xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center dark:border-emerald-900/70 dark:bg-[#11241C]/50">
                  <BookOpen className="mx-auto h-8 w-8 text-stone-400 dark:text-emerald-500/70" />
                  <h2
                    className="font-urdu mt-3 text-lg font-bold text-stone-900 dark:text-stone-100"
                    dir="rtl"
                  >
                    اس باب کا سبق ابھی محفوظ نہیں ہے
                  </h2>
                  <p
                    className="font-urdu mt-1.5 text-sm text-stone-600 dark:text-stone-300"
                    dir="rtl"
                  >
                    مکمل متن والے ٹیب سے کسی بھی فقرے کا درس تیار کریں یا اپنی عربی عبارت چسپاں کریں۔
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setViewMode('full-matn')}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>مکمل متن کھولیں ({fullMatnParagraphs.length} فقرات)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCustomPaste(true)}
                      className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-800 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Paste Arabic Matn</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Action Strip when lesson already exists */}
              {activeLessons.length > 0 && !loading && (
                <div className="no-print mb-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                    <span className="font-mono-tabular">
                      {activeLessons.length}{' '}
                      {activeLessons.length === 1 ? 'lesson saved' : 'lessons saved'} in this chapter
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleGenerate()}
                      className="inline-flex items-center gap-1.5 font-medium text-emerald-800 hover:underline dark:text-emerald-300"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Generate another passage · نیا درس تیار کریں</span>
                    </button>
                  </div>

                  {activeLessons.length > 1 && (
                    <nav
                      aria-label="Chapter lessons jump bar"
                      dir="rtl"
                      className="flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-200/90 bg-white/80 p-2.5 dark:border-emerald-900/60 dark:bg-[#11241C]/80"
                    >
                      <span className="font-urdu px-1.5 text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                        اس باب کے اسباق:
                      </span>
                      {activeLessons.map((lesson, idx) => (
                        <button
                          key={`jump-${lesson.id}`}
                          type="button"
                          onClick={() => {
                            const el = document.getElementById(`lesson-${lesson.id}`);
                            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 font-urdu text-xs font-medium text-stone-700 transition-colors hover:border-emerald-700 hover:bg-emerald-50 hover:text-emerald-900 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 dark:hover:border-emerald-500 dark:hover:text-emerald-200 whitespace-nowrap shrink-0"
                        >
                          <span className="font-mono-tabular text-[11px] text-emerald-800 dark:text-emerald-400">
                            {idx + 1}.
                          </span>
                          <span>
                            {lesson.paragraphIndex
                              ? `فقرہ ${lesson.paragraphIndex}`
                              : lesson.titleUrdu}
                          </span>
                        </button>
                      ))}
                    </nav>
                  )}
                </div>
              )}

              {/* Saved Lessons (Strict 5-Part Format) */}
              <div className="space-y-14">
                {activeLessons.map((lesson, idx) => (
                  <article
                    key={lesson.id}
                    id={`lesson-${lesson.id}`}
                    className="scroll-mt-32 border-b border-stone-200/90 pb-12 dark:border-emerald-900/60"
                  >
                    <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <span className="font-mono-tabular font-semibold text-emerald-900 dark:text-emerald-300">
                          {lesson.paragraphIndex
                            ? `فقرہ ${lesson.paragraphIndex}`
                            : `Lesson ${idx + 1}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-urdu text-stone-700 dark:text-stone-200" dir="rtl">
                          {lesson.titleUrdu}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lesson.sourceMode === 'custom' ? 'Custom Matn' : 'Curriculum Matn'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{lesson.words.length} words</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteLesson(lesson.id)}
                        aria-label="Delete saved lesson"
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-emerald-900/70 dark:text-stone-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <QudooriLessonBody
                      lesson={lesson}
                      label={currentBab ? currentBab.titleUrdu : currentKitab.titleUrdu}
                      showNahvi={showNahvi}
                      showSarfi={showSarfi}
                      reviewIds={reviewIds}
                      selectedWord={selectedWord}
                      getWordCardId={getWordCardId}
                      onSelectWord={setSelectedWord}
                      readAloud={readAloudProp}
                    />
                  </article>
                ))}
              </div>
            </>
          )}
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
                      {selectedWord.word.noteUrdu} · مختصر القدوری
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ReadAloudButton
                    audioKey={`qudoori-word-${selectedWord.lessonId}-${selectedWord.word.arabic}`}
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
                        transliteration: `مختصر القدوری — ${selectedWord.label}`,
                        english: selectedWord.word.noteUrdu,
                        urdu: selectedWord.word.urduMeaning,
                        location: `Qudoori ${currentKitab.order}`,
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
