import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GitBranch,
  Layers,
  ListFilter,
  Moon,
  Pause,
  Play,
  Plus,
  Printer,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { URDU_TRANSLATORS } from '../services/quranApi';
import { fetchAyahTahqeeq, fetchSurahInsights } from '../services/scholarService';
import { fetchAyahDars, getCachedAyahDars } from '../services/tafsirService';
import { useReadAloud } from '../hooks/useReadAloud';
import type {
  AudioSegment,
  AyahDarsData,
  AyahTahqeeq,
  LanguageDisplayMode,
  PaginatedVerses,
  QuranVerse,
  QuranWord,
  ReviewCard,
  Surah,
  SurahInsights,
  UrduTafsirSourceId,
  UrduTranslatorId,
} from '../types/quran';
import { AyahDarsPanel } from './AyahDarsPanel';
import { AyahTahqeeqPanel } from './AyahTahqeeqPanel';
import { ReadAloudSettingsBar } from './ReadAloudControls';
import { SurahInsightsPanel } from './SurahInsightsPanel';

interface DictionaryViewProps {
  surahs: Surah[];
  currentSurah: Surah | undefined;
  surahId: number;
  targetAyah: number;
  page: number;
  versesData: PaginatedVerses | null;
  loading: boolean;
  error: string | null;
  languageMode: LanguageDisplayMode;
  onChangeLanguageMode: (mode: LanguageDisplayMode) => void;
  urduTranslatorId: UrduTranslatorId;
  onChangeUrduTranslator: (id: UrduTranslatorId) => void;
  showTransliteration: boolean;
  onToggleTransliteration: () => void;
  showFullTranslation: boolean;
  onToggleFullTranslation: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onSelectSurah: (surahId: number, ayah?: number) => void;
  onChangePage: (page: number) => void;
  onOpenMobileSurahs: () => void;
  onPlayWord: (audioPath: string | null, wordKey: string) => void;
  onToggleVerseAudio: (
    verseKey: string,
    audioPath: string | null,
    segments: AudioSegment[],
    onNext?: () => void,
  ) => void;
  playingWordKey: string | null;
  verseAudioState: { verseKey: string; activeWordPosition: number | null; isPlaying: boolean };
  reviewCards: ReviewCard[];
  onAddToReview: (word: QuranWord, surahId: number, verseNumber: number) => void;
  bookmarkedVerses: string[];
  onToggleBookmark: (verseKey: string) => void;
  masteredLocations: string[];
  onToggleMastered: (location: string) => void;
  onRetryLoad: () => void;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  surahs: _surahs,
  currentSurah,
  surahId,
  targetAyah,
  page,
  versesData,
  loading,
  error,
  languageMode,
  onChangeLanguageMode,
  urduTranslatorId,
  onChangeUrduTranslator,
  showTransliteration,
  onToggleTransliteration,
  showFullTranslation,
  onToggleFullTranslation,
  isDark,
  onToggleTheme,
  onSelectSurah,
  onChangePage,
  onOpenMobileSurahs,
  onPlayWord,
  onToggleVerseAudio,
  playingWordKey,
  verseAudioState,
  reviewCards,
  onAddToReview,
  bookmarkedVerses,
  onToggleBookmark,
  masteredLocations,
  onToggleMastered,
  onRetryLoad,
}) => {
  const [selectedWord, setSelectedWord] = useState<{
    word: QuranWord;
    verse: QuranVerse;
  } | null>(null);
  const [ayahJump, setAyahJump] = useState<string>('');
  const ayahRefs = useRef<Record<number, HTMLElement | null>>({});

  // Surah-level Shan-e-Nuzul, Tashreeh, and Khulasah (preloaded for all 114 Surahs, open by default)
  const [insightsOpen, setInsightsOpen] = useState<boolean>(true);
  const [surahInsights, setSurahInsights] = useState<SurahInsights | null>(null);
  const [loadingInsights, setLoadingInsights] = useState<boolean>(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  // Per-Ayah authentic Tafsir / Dars (Ibn Kathir Urdu, Bayan-ul-Quran, Ma'arif-ul-Quran)
  const [tafsirSourceId, setTafsirSourceId] = useState<UrduTafsirSourceId>('160');
  const [expandedDarsKeys, setExpandedDarsKeys] = useState<string[]>([]);
  const [darsMap, setDarsMap] = useState<Record<string, AyahDarsData>>({});
  const [loadingDars, setLoadingDars] = useState<Record<string, boolean>>({});
  const [darsErrors, setDarsErrors] = useState<Record<string, string>>({});

  // Male-voice Read Aloud for Surah Dars & Ayah Tafsir
  const readAloud = useReadAloud();
  const readAloudProp = useMemo(
    () => ({
      playingKey: readAloud.playingKey,
      loadingKey: readAloud.loadingKey,
      onToggle: readAloud.toggleSpeak,
    }),
    [readAloud.playingKey, readAloud.loadingKey, readAloud.toggleSpeak],
  );

  // Nahvi Tarkeeb, Sarfi Tahqeeq & Tashreeh provision toggles
  const [showNahvi, setShowNahvi] = useState<boolean>(false);
  const [showSarfi, setShowSarfi] = useState<boolean>(false);
  const [showTashreeh, setShowTashreeh] = useState<boolean>(false);
  const [expandedAyahKeys, setExpandedAyahKeys] = useState<string[]>([]);
  const [tahqeeqMap, setTahqeeqMap] = useState<Record<string, AyahTahqeeq>>({});
  const [loadingTahqeeq, setLoadingTahqeeq] = useState<Record<string, boolean>>({});
  const [tahqeeqErrors, setTahqeeqErrors] = useState<Record<string, string>>({});

  const reviewCardIds = useMemo(() => new Set(reviewCards.map((c) => c.id)), [reviewCards]);
  const masteredSet = useMemo(() => new Set(masteredLocations), [masteredLocations]);
  const bookmarkSet = useMemo(() => new Set(bookmarkedVerses), [bookmarkedVerses]);

  // Reset Surah Insights when changing Surah, and fetch immediately when open
  useEffect(() => {
    setSurahInsights(null);
    setInsightsError(null);
    setExpandedAyahKeys([]);
    setExpandedDarsKeys([]);
    readAloud.stop();
    if (!insightsOpen || !currentSurah) return;

    let cancelled = false;
    setLoadingInsights(true);
    fetchSurahInsights(currentSurah)
      .then((data) => {
        if (!cancelled) {
          setSurahInsights(data);
          setLoadingInsights(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setInsightsError(err instanceof Error ? err.message : 'Failed to load Surah guide');
          setLoadingInsights(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [surahId, currentSurah, insightsOpen, readAloud.stop]);

  const handleToggleInsights = () => {
    const nextOpen = !insightsOpen;
    setInsightsOpen(nextOpen);
    if (nextOpen && currentSurah && !surahInsights && !loadingInsights) {
      setLoadingInsights(true);
      setInsightsError(null);
      fetchSurahInsights(currentSurah)
        .then((data) => {
          setSurahInsights(data);
          setLoadingInsights(false);
        })
        .catch((err: unknown) => {
          setInsightsError(err instanceof Error ? err.message : 'Failed to load Surah guide');
          setLoadingInsights(false);
        });
    }
  };

  const handleRetryInsights = () => {
    if (!currentSurah) return;
    setLoadingInsights(true);
    setInsightsError(null);
    fetchSurahInsights(currentSurah)
      .then((data) => {
        setSurahInsights(data);
        setLoadingInsights(false);
      })
      .catch((err: unknown) => {
        setInsightsError(err instanceof Error ? err.message : 'Failed to load Surah guide');
        setLoadingInsights(false);
      });
  };

  const loadVerseDars = (verseKey: string, sourceId: UrduTafsirSourceId = tafsirSourceId) => {
    const cacheKey = `${sourceId}:${verseKey}`;
    if (darsMap[cacheKey] || loadingDars[cacheKey]) return;

    const cached = getCachedAyahDars(verseKey, sourceId);
    if (cached) {
      setDarsMap((prev) => {
        const next = { ...prev };
        for (const vk of cached.coveredVerses) next[`${sourceId}:${vk}`] = cached;
        next[cacheKey] = cached;
        return next;
      });
      return;
    }

    setLoadingDars((prev) => ({ ...prev, [cacheKey]: true }));
    setDarsErrors((prev) => {
      const copy = { ...prev };
      delete copy[cacheKey];
      return copy;
    });

    fetchAyahDars(verseKey, sourceId)
      .then((data) => {
        setDarsMap((prev) => {
          const next = { ...prev };
          for (const vk of data.coveredVerses) {
            next[`${sourceId}:${vk}`] = data;
          }
          next[cacheKey] = data;
          return next;
        });
        setLoadingDars((prev) => ({ ...prev, [cacheKey]: false }));
      })
      .catch((err: unknown) => {
        setDarsErrors((prev) => ({
          ...prev,
          [cacheKey]: err instanceof Error ? err.message : 'Failed to load Ayah Tafsir',
        }));
        setLoadingDars((prev) => ({ ...prev, [cacheKey]: false }));
      });
  };

  // Auto-open & load Dars / Tafsir for the opening/target Ayah on each page so every Surah shows Dars immediately
  useEffect(() => {
    if (loading || !versesData || versesData.verses.length === 0) return;
    const focusVerse =
      versesData.verses.find((v) => v.verseNumber === targetAyah) || versesData.verses[0];
    if (!focusVerse) return;
    setExpandedDarsKeys((prev) =>
      prev.includes(focusVerse.verseKey) ? prev : [focusVerse.verseKey, ...prev],
    );
    loadVerseDars(focusVerse.verseKey, tafsirSourceId);
  }, [surahId, page, loading, versesData, targetAyah, tafsirSourceId]);

  const handleToggleAyahDars = (verseKey: string) => {
    const isOpen = expandedDarsKeys.includes(verseKey);
    if (isOpen) {
      setExpandedDarsKeys((prev) => prev.filter((k) => k !== verseKey));
      return;
    }
    setExpandedDarsKeys((prev) => [...prev, verseKey]);
    loadVerseDars(verseKey, tafsirSourceId);
  };

  const handleChangeTafsirSource = (nextSourceId: UrduTafsirSourceId) => {
    setTafsirSourceId(nextSourceId);
    for (const vk of expandedDarsKeys) {
      loadVerseDars(vk, nextSourceId);
    }
  };

  const loadVerseTahqeeq = (verse: QuranVerse) => {
    if (tahqeeqMap[verse.verseKey] || loadingTahqeeq[verse.verseKey]) return;
    setLoadingTahqeeq((prev) => ({ ...prev, [verse.verseKey]: true }));
    setTahqeeqErrors((prev) => {
      const copy = { ...prev };
      delete copy[verse.verseKey];
      return copy;
    });

    fetchAyahTahqeeq(verse)
      .then((data) => {
        setTahqeeqMap((prev) => ({ ...prev, [verse.verseKey]: data }));
        setLoadingTahqeeq((prev) => ({ ...prev, [verse.verseKey]: false }));
      })
      .catch((err: unknown) => {
        setTahqeeqErrors((prev) => ({
          ...prev,
          [verse.verseKey]: err instanceof Error ? err.message : 'Failed to load Tahqeeq',
        }));
        setLoadingTahqeeq((prev) => ({ ...prev, [verse.verseKey]: false }));
      });
  };

  const handleToggleAyahTahqeeq = (verse: QuranVerse) => {
    const isOpen = expandedAyahKeys.includes(verse.verseKey);
    if (isOpen) {
      setExpandedAyahKeys((prev) => prev.filter((k) => k !== verse.verseKey));
      return;
    }
    if (!showNahvi && !showSarfi && !showTashreeh) {
      setShowNahvi(true);
      setShowSarfi(true);
      setShowTashreeh(true);
    }
    setExpandedAyahKeys((prev) => [...prev, verse.verseKey]);
    loadVerseTahqeeq(verse);
  };

  const handleToggleToolbarProvision = (which: 'nahvi' | 'sarfi' | 'tashreeh') => {
    const currentlyOn =
      which === 'nahvi' ? showNahvi : which === 'sarfi' ? showSarfi : showTashreeh;
    const nextOn = !currentlyOn;

    if (which === 'nahvi') setShowNahvi(nextOn);
    if (which === 'sarfi') setShowSarfi(nextOn);
    if (which === 'tashreeh') setShowTashreeh(nextOn);

    if (nextOn && versesData && versesData.verses.length > 0 && expandedAyahKeys.length === 0) {
      const targetVerse =
        versesData.verses.find((v) => v.verseNumber === targetAyah) || versesData.verses[0];
      if (targetVerse) {
        setExpandedAyahKeys([targetVerse.verseKey]);
        loadVerseTahqeeq(targetVerse);
      }
    }
  };

  useEffect(() => {
    if (!loading && versesData && targetAyah > 1) {
      const el = ayahRefs.current[targetAyah];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [loading, versesData, targetAyah]);

  const handleWordClick = (word: QuranWord, verse: QuranVerse) => {
    if (word.charType !== 'word') return;
    setSelectedWord({ word, verse });
    onPlayWord(word.audioUrl, word.location);
  };

  const handleStepWord = (direction: -1 | 1) => {
    if (!selectedWord || !versesData) return;
    const allWordEntries: { word: QuranWord; verse: QuranVerse }[] = [];
    for (const v of versesData.verses) {
      for (const w of v.words) {
        if (w.charType === 'word') {
          allWordEntries.push({ word: w, verse: v });
        }
      }
    }
    const idx = allWordEntries.findIndex((e) => e.word.location === selectedWord.word.location);
    if (idx === -1) return;
    const nextIdx = idx + direction;
    if (nextIdx >= 0 && nextIdx < allWordEntries.length) {
      const next = allWordEntries[nextIdx];
      setSelectedWord(next);
      onPlayWord(next.word.audioUrl, next.word.location);
    }
  };

  const handleAyahJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(ayahJump, 10);
    if (!currentSurah || Number.isNaN(num) || num < 1 || num > currentSurah.versesCount) return;
    onSelectSurah(surahId, num);
    const el = ayahRefs.current[num];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setAyahJump('');
  };

  const handleExportCsv = () => {
    if (!versesData || !currentSurah) return;
    const rows = [
      ['Surah', 'Ayah', 'Word Position', 'Arabic', 'Transliteration', 'English', 'Urdu'].join(','),
    ];
    for (const verse of versesData.verses) {
      for (const w of verse.words) {
        if (w.charType !== 'word') continue;
        const esc = (val: string) => `"${val.replace(/"/g, '""')}"`;
        rows.push(
          [
            esc(currentSurah.nameSimple),
            String(verse.verseNumber),
            String(w.position),
            esc(w.textUthmani),
            esc(w.transliteration),
            esc(w.englishTranslation),
            esc(w.urduTranslation),
          ].join(','),
        );
      }
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mufradaat-surah-${surahId}-${currentSurah.nameSimple.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 min-w-0">
      {/* Workspace Toolbar */}
      <div className="no-print border-b border-stone-200/90 bg-white/80 px-4 py-3 dark:border-emerald-900/60 dark:bg-[#10221A]/80 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Surah Selector trigger */}
            <button
              type="button"
              onClick={onOpenMobileSurahs}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
            >
              <ListFilter className="h-3.5 w-3.5" />
              <span>Surahs ({surahId})</span>
            </button>

            {/* Language Mode Segmented Control */}
            <div
              role="group"
              aria-label="Translation language display"
              className="inline-flex items-center rounded-lg bg-stone-100 p-0.5 dark:bg-[#0B1913]"
            >
              {(
                [
                  { id: 'both', label: 'English + Urdu' },
                  { id: 'urdu', label: 'Urdu Only' },
                  { id: 'english', label: 'English Only' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguageMode(opt.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    languageMode === opt.id
                      ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Urdu Translator Selector */}
            {languageMode !== 'english' && (
              <select
                aria-label="Urdu translator"
                value={urduTranslatorId}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeUrduTranslator(
                    val === 'taqi_usmani' ? 'taqi_usmani' : (Number(val) as UrduTranslatorId),
                  );
                }}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200"
              >
                {URDU_TRANSLATORS.map((t) => (
                  <option key={t.id} value={t.id}>
                    Urdu: {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Ayah quick jump */}
            <form onSubmit={handleAyahJumpSubmit} className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={currentSurah?.versesCount || 286}
                value={ayahJump}
                onChange={(e) => setAyahJump(e.target.value)}
                placeholder="Ayah #"
                aria-label="Jump to Ayah number"
                className="w-20 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-100"
              />
              <button
                type="submit"
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
              >
                Go
              </button>
            </form>

            <button
              type="button"
              onClick={onToggleTransliteration}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showTransliteration
                  ? 'border-emerald-700/40 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                  : 'border-stone-200 bg-white text-stone-600 hover:text-stone-900 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-400'
              }`}
            >
              Translit
            </button>

            <button
              type="button"
              onClick={onToggleFullTranslation}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showFullTranslation
                  ? 'border-emerald-700/40 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                  : 'border-stone-200 bg-white text-stone-600 hover:text-stone-900 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-400'
              }`}
            >
              Full Ayah
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!versesData}
              title="Download CSV"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title="Print Surah study sheet"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
            </button>

            {/* Nahvi Tarkeeb, Sarfi Tahqeeq, Tashreeh & Day/Night Mode Group */}
            <div className="flex items-center gap-1.5 border-l border-stone-200 pl-2 dark:border-emerald-900/70">
              <button
                type="button"
                onClick={() => handleToggleToolbarProvision('nahvi')}
                aria-pressed={showNahvi}
                title="Toggle Nahvi Tarkeeb (Syntax analysis below Ayah)"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  showNahvi
                    ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Nahvi Tarkeeb</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleToolbarProvision('sarfi')}
                aria-pressed={showSarfi}
                title="Toggle Sarfi Tahqeeq (Morphology analysis below Ayah)"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  showSarfi
                    ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Sarfi Tahqeeq</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleToolbarProvision('tashreeh')}
                aria-pressed={showTashreeh}
                title="Toggle Ayah Tashreeh, Mafhoom & Khulasah"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  showTashreeh
                    ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Tashreeh</span>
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

      {/* Main Content Stage */}
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Surah Header */}
        {currentSurah && (
          <div className="mb-8 border-b border-stone-200/90 pb-7 dark:border-emerald-900/60">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span className="font-mono-tabular">Surah {currentSurah.id} of 114</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{currentSurah.revelationPlace}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{currentSurah.versesCount} Ayahs</span>
                </div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100 sm:text-4xl">
                  {currentSurah.nameSimple}{' '}
                  <span className="font-normal text-stone-500 dark:text-stone-400">
                    — {currentSurah.translatedName}
                  </span>
                </h1>
              </div>

              <div className="flex items-center gap-4">
                <span className="font-arabic text-3xl text-emerald-900 dark:text-emerald-300 sm:text-4xl">
                  سُورَةُ {currentSurah.nameArabic}
                </span>
              </div>
            </div>

            {currentSurah.bismillahPre && (
              <div className="mt-6 text-center">
                <p className="font-arabic text-2xl text-stone-800 dark:text-stone-200 sm:text-3xl">
                  بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                </p>
                {languageMode !== 'urdu' && (
                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    In the name of Allah, the Entirely Merciful, the Especially Merciful
                  </p>
                )}
                {languageMode !== 'english' && (
                  <p className="font-urdu mt-1 text-sm text-stone-600 dark:text-stone-300">
                    شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے
                  </p>
                )}
              </div>
            )}

            <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">
              Click any Arabic word for pronunciation &amp; meaning, open <strong className="font-semibold text-stone-700 dark:text-stone-200">درسِ آیت · Tafsir</strong> below any Ayah for authentic Ibn Kathir / Ma&apos;arif-ul-Quran commentary, or click <strong className="font-semibold text-stone-700 dark:text-stone-200">Tahqeeq</strong> for Nahvi &amp; Sarfi grammar.
            </p>

            {/* Male-Voice Read Aloud Controls for Surah Dars & Tafsir */}
            <div className="mt-4">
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

            {/* Surah-level Shan-e-Nuzul, Tashreeh & Khulasah (preloaded for all 114 Surahs) */}
            <SurahInsightsPanel
              surah={currentSurah}
              languageMode={languageMode}
              isOpen={insightsOpen}
              onToggleOpen={handleToggleInsights}
              insights={surahInsights}
              loading={loadingInsights}
              error={insightsError}
              onRetry={handleRetryInsights}
              readAloud={readAloudProp}
            />
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="space-y-8 py-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="animate-pulse border-b border-stone-200/70 pb-8 dark:border-emerald-900/40"
              >
                <div className="mb-4 h-4 w-24 rounded bg-stone-200 dark:bg-emerald-900/50" />
                <div className="flex flex-row-reverse flex-wrap gap-3">
                  {[1, 2, 3, 4, 5].map((w) => (
                    <div
                      key={w}
                      className="h-28 w-28 rounded-xl bg-stone-200/70 dark:bg-emerald-900/30"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-6 text-center dark:border-red-900/50 dark:bg-red-950/20">
            <p className="text-sm font-medium text-red-800 dark:text-red-300">{error}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-4 rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry Loading Surah
            </button>
          </div>
        )}

        {/* Word-by-Word Ayah Stream */}
        {!loading && !error && versesData && (
          <div className="space-y-10">
            {versesData.verses.map((verse, idx) => {
              const isVersePlaying =
                verseAudioState.isPlaying && verseAudioState.verseKey === verse.verseKey;
              const isBookmarked = bookmarkSet.has(verse.verseKey);
              const nextVerse = versesData.verses[idx + 1];

              return (
                <article
                  key={verse.verseKey}
                  ref={(el) => {
                    ayahRefs.current[verse.verseNumber] = el;
                  }}
                  className={`border-b border-stone-200/80 pb-9 transition-colors dark:border-emerald-900/50 ${
                    targetAyah === verse.verseNumber
                      ? 'scroll-mt-24'
                      : ''
                  }`}
                >
                  {/* Ayah Meta & Audio Controls */}
                  <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-mono-tabular font-semibold text-emerald-900 dark:text-emerald-300">
                        {verse.verseKey}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">Juz {verse.juzNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">Page {verse.pageNumber}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleVerseAudio(
                            verse.verseKey,
                            verse.audioUrl,
                            verse.audioSegments,
                            nextVerse
                              ? () =>
                                  onToggleVerseAudio(
                                    nextVerse.verseKey,
                                    nextVerse.audioUrl,
                                    nextVerse.audioSegments,
                                  )
                              : undefined,
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isVersePlaying
                            ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                            : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200 dark:hover:bg-[#162E24]'
                        }`}
                      >
                        {isVersePlaying ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            <span>Pause Ayah</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span>Play Ayah</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleAyahDars(verse.verseKey)}
                        aria-expanded={expandedDarsKeys.includes(verse.verseKey)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-urdu text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          expandedDarsKeys.includes(verse.verseKey)
                            ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                            : 'border-emerald-800/30 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>
                          {expandedDarsKeys.includes(verse.verseKey)
                            ? 'تفسیر چھپائیں'
                            : 'درسِ آیت · Tafsir'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleAyahTahqeeq(verse)}
                        aria-expanded={expandedAyahKeys.includes(verse.verseKey)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          expandedAyahKeys.includes(verse.verseKey)
                            ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                            : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200 dark:hover:bg-[#162E24]'
                        }`}
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>
                          {expandedAyahKeys.includes(verse.verseKey)
                            ? 'Hide Tahqeeq'
                            : 'Tahqeeq · تحقیق'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleBookmark(verse.verseKey)}
                        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark ayah'}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isBookmarked
                            ? 'border-amber-600/40 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300'
                            : 'border-stone-200 bg-white text-stone-600 hover:text-stone-900 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-300'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  {/* RTL Word-by-Word Grid */}
                  <div
                    dir="rtl"
                    className="flex flex-wrap items-stretch gap-2.5 sm:gap-3"
                  >
                    {verse.words.map((word) => {
                      if (word.charType !== 'word') {
                        return (
                          <div
                            key={word.location}
                            className="flex items-center justify-center px-2 text-amber-700 dark:text-amber-400"
                            title={`End of Ayah ${verse.verseNumber}`}
                          >
                            <span className="font-arabic text-2xl">﴿{word.textUthmani}﴾</span>
                          </div>
                        );
                      }

                      const isActiveRecitation =
                        isVersePlaying && verseAudioState.activeWordPosition === word.position;
                      const isPlayingSingle = playingWordKey === word.location;
                      const isSelected = selectedWord?.word.location === word.location;
                      const isMastered = masteredSet.has(word.location);

                      return (
                        <button
                          key={word.location}
                          type="button"
                          onClick={() => handleWordClick(word, verse)}
                          className={`group relative flex min-w-[116px] max-w-[200px] flex-col items-center justify-between rounded-xl border px-3.5 py-3 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                            isActiveRecitation || isPlayingSingle
                              ? 'border-emerald-700 bg-emerald-50/90 shadow-xs dark:border-emerald-400 dark:bg-emerald-500/20'
                              : isSelected
                                ? 'border-emerald-800 bg-white ring-1 ring-emerald-800/30 dark:border-emerald-400 dark:bg-[#162E24] dark:ring-emerald-400/30'
                                : 'border-stone-200/90 bg-white hover:border-emerald-700/50 hover:bg-stone-50/70 dark:border-emerald-900/60 dark:bg-[#11241C] dark:hover:border-emerald-600/60 dark:hover:bg-[#162E24]'
                          }`}
                        >
                          {/* Top subtle markers */}
                          <div className="mb-1 flex w-full items-center justify-between text-[10px] text-stone-400 dark:text-stone-500">
                            <Volume2
                              className={`h-3 w-3 transition-opacity ${
                                isPlayingSingle || isActiveRecitation
                                  ? 'opacity-100 text-emerald-700 dark:text-emerald-300'
                                  : 'opacity-0 group-hover:opacity-100'
                              }`}
                            />
                            {isMastered && (
                              <span
                                className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400"
                                title="Mastered"
                              >
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </div>

                          {/* Arabic Uthmani Word */}
                          <div className="font-arabic text-2xl sm:text-[28px] text-stone-950 dark:text-stone-50">
                            {word.textUthmani}
                          </div>

                          {/* Transliteration */}
                          {showTransliteration && word.transliteration && (
                            <div
                              dir="ltr"
                              className="mt-1 font-mono text-[11px] text-stone-500 dark:text-stone-400"
                            >
                              {word.transliteration}
                            </div>
                          )}

                          {/* English + Urdu Word Meanings */}
                          <div className="mt-2.5 w-full space-y-1.5 border-t border-stone-100 pt-2 dark:border-emerald-900/40">
                            {languageMode !== 'urdu' && (
                              <div
                                dir="ltr"
                                className="text-xs font-medium leading-snug text-stone-700 dark:text-stone-200"
                              >
                                {word.englishTranslation || '—'}
                              </div>
                            )}

                            {languageMode !== 'english' && (
                              <div
                                dir="rtl"
                                className="font-urdu text-sm font-medium text-emerald-900 dark:text-emerald-300"
                              >
                                {word.urduTranslation || '—'}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Full Ayah Translations (English & Urdu) */}
                  {showFullTranslation && (
                    <div className="mt-6 space-y-3 pt-2">
                      {languageMode !== 'urdu' && verse.englishTranslation && (
                        <p className="text-[15px] leading-relaxed text-stone-700 dark:text-stone-300">
                          <span className="mr-2 font-mono-tabular text-xs font-semibold text-stone-400 dark:text-stone-500">
                            EN
                          </span>
                          {verse.englishTranslation}
                        </p>
                      )}
                      {languageMode !== 'english' && verse.urduTranslation && (
                        <p
                          dir="rtl"
                          className="font-urdu text-lg text-stone-800 dark:text-stone-200"
                        >
                          {verse.urduTranslation}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Per-Ayah Authentic Tafsir / Dars (Ibn Kathir, Bayan-ul-Quran, Ma'arif-ul-Quran) */}
                  {expandedDarsKeys.includes(verse.verseKey) && (
                    <AyahDarsPanel
                      verseKey={verse.verseKey}
                      languageMode={languageMode}
                      tafsirSourceId={tafsirSourceId}
                      onChangeTafsirSource={handleChangeTafsirSource}
                      data={darsMap[`${tafsirSourceId}:${verse.verseKey}`]}
                      loading={Boolean(loadingDars[`${tafsirSourceId}:${verse.verseKey}`])}
                      error={darsErrors[`${tafsirSourceId}:${verse.verseKey}`]}
                      onRetry={() => loadVerseDars(verse.verseKey, tafsirSourceId)}
                      onClose={() =>
                        setExpandedDarsKeys((prev) => prev.filter((k) => k !== verse.verseKey))
                      }
                      readAloud={readAloudProp}
                    />
                  )}

                  {/* Per-Ayah Nahvi Tarkeeb, Sarfi Tahqeeq & Tashreeh Panel */}
                  {expandedAyahKeys.includes(verse.verseKey) && (
                    <AyahTahqeeqPanel
                      verseKey={verse.verseKey}
                      languageMode={languageMode}
                      showNahvi={showNahvi}
                      showSarfi={showSarfi}
                      showTashreeh={showTashreeh}
                      data={tahqeeqMap[verse.verseKey]}
                      loading={Boolean(loadingTahqeeq[verse.verseKey])}
                      error={tahqeeqErrors[verse.verseKey]}
                      onRetry={() => loadVerseTahqeeq(verse)}
                      onClose={() =>
                        setExpandedAyahKeys((prev) => prev.filter((k) => k !== verse.verseKey))
                      }
                    />
                  )}
                </article>
              );
            })}

            {/* Pagination & Surah Navigation */}
            <div className="no-print flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={surahId <= 1}
                  onClick={() => onSelectSurah(surahId - 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous Surah</span>
                </button>
                <button
                  type="button"
                  disabled={surahId >= 114}
                  onClick={() => onSelectSurah(surahId + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200"
                >
                  <span>Next Surah</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {versesData.totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => onChangePage(page - 1)}
                    className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200"
                  >
                    Prev Page
                  </button>
                  <span className="font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                    Page {page} of {versesData.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= versesData.totalPages}
                    onClick={() => onChangePage(page + 1)}
                    className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200"
                  >
                    Next Page
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky Word Study Inspector when a word is clicked */}
      {selectedWord && (
        <div className="no-print sticky bottom-4 z-20 mx-auto max-w-4xl px-4">
          <div className="rounded-2xl border border-stone-300/90 bg-white/95 p-4 shadow-lg backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#11241C]/95">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => onPlayWord(selectedWord.word.audioUrl, selectedWord.word.location)}
                  aria-label="Replay word pronunciation"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
                >
                  <Volume2 className="h-5 w-5" />
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="font-arabic text-2xl text-stone-950 dark:text-stone-50">
                      {selectedWord.word.textUthmani}
                    </span>
                    <span className="font-mono text-xs text-stone-500 dark:text-stone-400">
                      {selectedWord.word.transliteration}
                    </span>
                    <span className="font-mono-tabular text-xs text-stone-400 dark:text-stone-500">
                      {selectedWord.word.location}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
                      {selectedWord.word.englishTranslation}
                    </span>
                    <span className="text-stone-300 dark:text-emerald-800" aria-hidden="true">
                      /
                    </span>
                    <span className="font-urdu text-base font-medium text-emerald-900 dark:text-emerald-300">
                      {selectedWord.word.urduTranslation}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleStepWord(-1)}
                  title="Previous word"
                  className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-100 dark:border-emerald-900/70 dark:text-stone-300 dark:hover:bg-emerald-900/40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepWord(1)}
                  title="Next word"
                  className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-100 dark:border-emerald-900/70 dark:text-stone-300 dark:hover:bg-emerald-900/40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleMastered(selectedWord.word.location)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    masteredSet.has(selectedWord.word.location)
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#162E24] dark:text-stone-200'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{masteredSet.has(selectedWord.word.location) ? 'Mastered' : 'Mark Mastered'}</span>
                </button>

                <button
                  type="button"
                  disabled={reviewCardIds.has(selectedWord.word.location)}
                  onClick={() =>
                    onAddToReview(
                      selectedWord.word,
                      surahId,
                      selectedWord.verse.verseNumber,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:bg-stone-300 disabled:text-stone-600 dark:bg-emerald-500 dark:text-emerald-950 dark:disabled:bg-emerald-900/50 dark:disabled:text-emerald-400 whitespace-nowrap shrink-0"
                >
                  {reviewCardIds.has(selectedWord.word.location) ? (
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
                  aria-label="Close word inspector"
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
  );
};
