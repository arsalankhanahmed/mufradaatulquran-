import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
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
import type {
  AudioSegment,
  LanguageDisplayMode,
  PaginatedVerses,
  QuranVerse,
  QuranWord,
  ReviewCard,
  Surah,
  UrduTranslatorId,
} from '../types/quran';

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
  surahs,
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

  const reviewCardIds = useMemo(() => new Set(reviewCards.map((c) => c.id)), [reviewCards]);
  const masteredSet = useMemo(() => new Set(masteredLocations), [masteredLocations]);
  const bookmarkSet = useMemo(() => new Set(bookmarkedVerses), [bookmarkedVerses]);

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
                onChange={(e) => onChangeUrduTranslator(Number(e.target.value) as UrduTranslatorId)}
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

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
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
              Click any Arabic word to hear its pronunciation and inspect its English &amp; Urdu meanings.
            </p>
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
