import { useCallback, useEffect, useMemo, useState } from 'react';
import { AfaalAsmaView } from './components/AfaalAsmaView';
import { BooksHubView, type SelectedBookId } from './components/BooksHubView';
import { CommonWordsView } from './components/CommonWordsView';
import { DictionaryView } from './components/DictionaryView';
import { QuizView } from './components/QuizView';
import { ReviewView } from './components/ReviewView';
import { SurahSidebar } from './components/SurahSidebar';
import { TopBar } from './components/TopBar';
import { useQuranAudio } from './hooks/useQuranAudio';
import { fetchChapters, fetchSurahVerses } from './services/quranApi';
import {
  addCardToReview,
  gradeReviewCard,
  loadReviewCards,
  loadStudyStats,
  recordReviewAction,
  removeCardFromReview,
  saveStudyStats,
} from './services/srsStore';
import type {
  AppView,
  CommonWordEntry,
  LanguageDisplayMode,
  PaginatedVerses,
  QuranWord,
  ReviewCard,
  StudyStats,
  Surah,
  UrduTranslatorId,
} from './types/quran';

const PER_PAGE = 25;

interface ParsedRoute {
  view: AppView;
  surahId: number;
  ayah: number;
}

function parseHashRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#\/?/, '');
  if (clean.startsWith('afaal-asma')) return { view: 'afaal-asma', surahId: 1, ayah: 1 };
  if (clean.startsWith('common')) return { view: 'common', surahId: 1, ayah: 1 };
  if (clean.startsWith('quiz')) return { view: 'quiz', surahId: 1, ayah: 1 };
  if (clean.startsWith('books') || clean.startsWith('qudoori')) {
    return { view: 'qudoori', surahId: 1, ayah: 1 };
  }
  if (clean.startsWith('shashi')) return { view: 'shashi', surahId: 1, ayah: 1 };
  if (clean.startsWith('kafiyah')) return { view: 'kafiyah', surahId: 1, ayah: 1 };
  if (clean.startsWith('tahzeeb')) return { view: 'tahzeeb', surahId: 1, ayah: 1 };
  if (clean.startsWith('tahawiyyah')) return { view: 'tahawiyyah', surahId: 1, ayah: 1 };
  if (clean.startsWith('nafhat')) return { view: 'nafhat', surahId: 1, ayah: 1 };
  if (clean.startsWith('muallim')) return { view: 'muallim', surahId: 1, ayah: 1 };
  if (clean.startsWith('mabadi')) return { view: 'mabadi', surahId: 1, ayah: 1 };
  if (clean.startsWith('review')) return { view: 'review', surahId: 1, ayah: 1 };

  // Match #/d/1/s1.0 or d/2/s255
  const match = clean.match(/^d\/(\d+)(?:\/s(\d+)(?:\.\d+)?)?/i);
  if (match) {
    const sId = Math.min(114, Math.max(1, Number(match[1]) || 1));
    const ayahNum = Math.max(1, Number(match[2]) || 1);
    return { view: 'dictionary', surahId: sId, ayah: ayahNum };
  }

  return { view: 'dictionary', surahId: 1, ayah: 1 };
}

export default function App() {
  const initialRoute = useMemo(() => parseHashRoute(window.location.hash), []);

  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [activeBook, setActiveBook] = useState<SelectedBookId>(
    initialRoute.view === 'mabadi'
      ? 'mabadi'
      : initialRoute.view === 'shashi'
        ? 'shashi'
        : initialRoute.view === 'kafiyah'
          ? 'kafiyah'
          : initialRoute.view === 'tahzeeb'
            ? 'tahzeeb'
            : initialRoute.view === 'tahawiyyah'
              ? 'tahawiyyah'
              : initialRoute.view === 'nafhat'
                ? 'nafhat'
                : initialRoute.view === 'muallim'
                  ? 'muallim'
                  : 'qudoori',
  );
  const [surahId, setSurahId] = useState<number>(initialRoute.surahId);
  const [targetAyah, setTargetAyah] = useState<number>(initialRoute.ayah);
  const [page, setPage] = useState<number>(Math.ceil(initialRoute.ayah / PER_PAGE));

  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [versesData, setVersesData] = useState<PaginatedVerses | null>(null);
  const [loadingVerses, setLoadingVerses] = useState<boolean>(true);
  const [versesError, setVersesError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [mobileSurahsOpen, setMobileSurahsOpen] = useState(false);

  // Preferences persisted in localStorage
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mufradaat_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [languageMode, setLanguageMode] = useState<LanguageDisplayMode>(() => {
    try {
      const saved = localStorage.getItem('mufradaat_lang_mode');
      if (saved === 'both' || saved === 'urdu' || saved === 'english') return saved;
    } catch {
      // ignore
    }
    return 'both';
  });

  const [urduTranslatorId, setUrduTranslatorId] = useState<UrduTranslatorId>(() => {
    try {
      const raw = localStorage.getItem('mufradaat_ur_translator_v2');
      if (raw === 'taqi_usmani') return 'taqi_usmani';
      const saved = Number(raw);
      if (saved === 234 || saved === 54 || saved === 97) return saved;
    } catch {
      // ignore
    }
    return 'taqi_usmani';
  });

  const [showTransliteration, setShowTransliteration] = useState<boolean>(true);
  const [showFullTranslation, setShowFullTranslation] = useState<boolean>(true);

  const [reviewCards, setReviewCards] = useState<ReviewCard[]>(() => loadReviewCards());
  const [studyStats, setStudyStats] = useState<StudyStats>(() => loadStudyStats());

  const { playingWordKey, verseState, playWord, toggleVerse, stopAll } = useQuranAudio();

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('mufradaat_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist language & translator preferences
  useEffect(() => {
    try {
      localStorage.setItem('mufradaat_lang_mode', languageMode);
    } catch {
      // ignore
    }
  }, [languageMode]);

  useEffect(() => {
    try {
      localStorage.setItem('mufradaat_ur_translator_v2', String(urduTranslatorId));
    } catch {
      // ignore
    }
  }, [urduTranslatorId]);

  // Set default hash #/d/1/s1.0 if empty
  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/d/1/s1.0');
    }
  }, []);

  // Listen to browser hashchange (back/forward navigation)
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      setActiveView(parsed.view);
      if (parsed.view === 'mabadi') {
        setActiveBook('mabadi');
      } else if (parsed.view === 'shashi') {
        setActiveBook('shashi');
      } else if (parsed.view === 'kafiyah') {
        setActiveBook('kafiyah');
      } else if (parsed.view === 'tahzeeb') {
        setActiveBook('tahzeeb');
      } else if (parsed.view === 'tahawiyyah') {
        setActiveBook('tahawiyyah');
      } else if (parsed.view === 'nafhat') {
        setActiveBook('nafhat');
      } else if (parsed.view === 'muallim') {
        setActiveBook('muallim');
      } else if (parsed.view === 'qudoori' || parsed.view === 'books') {
        setActiveBook('qudoori');
      }
      if (parsed.view === 'dictionary') {
        setSurahId(parsed.surahId);
        setTargetAyah(parsed.ayah);
        setPage(Math.ceil(parsed.ayah / PER_PAGE));
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Load 114 Surahs list
  useEffect(() => {
    let cancelled = false;
    fetchChapters()
      .then((list) => {
        if (!cancelled) setSurahs(list);
      })
      .catch(() => {
        // Fallback handled if chapters fail; verses still load
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load verses for active Surah & page
  useEffect(() => {
    let cancelled = false;
    setLoadingVerses(true);
    setVersesError(null);

    fetchSurahVerses(surahId, page, PER_PAGE, urduTranslatorId)
      .then((data) => {
        if (!cancelled) {
          setVersesData(data);
          setLoadingVerses(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setVersesError(err instanceof Error ? err.message : 'Failed to load verses');
          setLoadingVerses(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [surahId, page, urduTranslatorId, reloadNonce]);

  const currentSurah = useMemo(
    () => surahs.find((s) => s.id === surahId),
    [surahs, surahId],
  );

  const navigateView = useCallback(
    (view: AppView) => {
      stopAll();
      if (view === 'books') {
        setActiveView(activeBook);
        window.location.hash = `#/${activeBook}`;
        return;
      }
      setActiveView(view);
      if (
        view === 'mabadi' ||
        view === 'qudoori' ||
        view === 'shashi' ||
        view === 'kafiyah' ||
        view === 'tahzeeb' ||
        view === 'tahawiyyah' ||
        view === 'nafhat' ||
        view === 'muallim'
      ) {
        setActiveBook(view);
      }
      if (view === 'dictionary') {
        window.location.hash = `#/d/${surahId}/s${targetAyah}.0`;
      } else {
        window.location.hash = `#/${view}`;
      }
    },
    [stopAll, surahId, targetAyah, activeBook],
  );

  const handleSelectBook = useCallback((book: SelectedBookId) => {
    setActiveBook(book);
    setActiveView(book);
    window.location.hash = `#/${book}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectSurah = useCallback(
    (nextSurahId: number, ayah = 1) => {
      stopAll();
      const bounded = Math.min(114, Math.max(1, nextSurahId));
      setActiveView('dictionary');
      setSurahId(bounded);
      setTargetAyah(ayah);
      setPage(Math.ceil(ayah / PER_PAGE));
      window.location.hash = `#/d/${bounded}/s${ayah}.0`;
      if (ayah === 1) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [stopAll],
  );

  const handleChangePage = useCallback(
    (nextPage: number) => {
      stopAll();
      const firstAyahOfPage = (nextPage - 1) * PER_PAGE + 1;
      setPage(nextPage);
      setTargetAyah(firstAyahOfPage);
      window.location.hash = `#/d/${surahId}/s${firstAyahOfPage}.0`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [stopAll, surahId],
  );

  const handleAddWordToReview = useCallback(
    (word: QuranWord, sId: number, verseNumber: number) => {
      setReviewCards((prev) =>
        addCardToReview(prev, {
          id: word.location,
          arabic: word.textUthmani,
          transliteration: word.transliteration,
          english: word.englishTranslation,
          urdu: word.urduTranslation,
          location: word.location,
          surahId: sId,
          verseNumber,
          audioUrl: word.audioUrl,
        }),
      );
    },
    [],
  );

  const handleAddCommonToReview = useCallback((entry: CommonWordEntry) => {
    const [s, a] = entry.sampleLocation.split(':').map(Number);
    setReviewCards((prev) =>
      addCardToReview(prev, {
        id: entry.id,
        arabic: entry.arabic,
        transliteration: entry.transliteration,
        english: entry.english,
        urdu: entry.urdu,
        location: entry.sampleLocation,
        surahId: s || 1,
        verseNumber: a || 1,
        audioUrl: entry.audioPath,
      }),
    );
  }, []);

  const handleAddQuizWordToReview = useCallback(
    (item: {
      id: string;
      arabic: string;
      transliteration: string;
      english: string;
      urdu: string;
      location: string;
      audioUrl: string | null;
    }) => {
      const [s, a] = item.location.split(':').map(Number);
      setReviewCards((prev) =>
        addCardToReview(prev, {
          id: item.id,
          arabic: item.arabic,
          transliteration: item.transliteration,
          english: item.english,
          urdu: item.urdu,
          location: item.location,
          surahId: s || 1,
          verseNumber: a || 1,
          audioUrl: item.audioUrl,
        }),
      );
    },
    [],
  );

  const handleGradeCard = useCallback((cardId: string, grade: 1 | 2 | 3 | 4) => {
    setReviewCards((prev) => gradeReviewCard(prev, cardId, grade));
    setStudyStats((prev) => recordReviewAction(prev));
  }, []);

  const handleRemoveCard = useCallback((cardId: string) => {
    setReviewCards((prev) => removeCardFromReview(prev, cardId));
  }, []);

  const handleToggleMastered = useCallback((location: string) => {
    setStudyStats((prev) => {
      const exists = prev.masteredLocations.includes(location);
      const next: StudyStats = {
        ...prev,
        masteredLocations: exists
          ? prev.masteredLocations.filter((l) => l !== location)
          : [...prev.masteredLocations, location],
      };
      saveStudyStats(next);
      return next;
    });
  }, []);

  const handleToggleBookmark = useCallback((verseKey: string) => {
    setStudyStats((prev) => {
      const exists = prev.bookmarkedVerses.includes(verseKey);
      const next: StudyStats = {
        ...prev,
        bookmarkedVerses: exists
          ? prev.bookmarkedVerses.filter((v) => v !== verseKey)
          : [...prev.bookmarkedVerses, verseKey],
      };
      saveStudyStats(next);
      return next;
    });
  }, []);

  const dueReviewCount = useMemo(() => {
    const now = Date.now();
    return reviewCards.filter((c) => c.nextReviewAt <= now).length;
  }, [reviewCards]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-stone-900 dark:bg-[#0B1913] dark:text-stone-100">
      <TopBar
        activeView={activeView}
        onNavigate={navigateView}
        dueReviewCount={dueReviewCount}
      />

      <main className="flex-1 flex">
        {activeView === 'dictionary' && (
          <div className="mx-auto flex w-full max-w-[1440px]">
            <SurahSidebar
              surahs={surahs}
              selectedSurahId={surahId}
              onSelectSurah={(id) => selectSurah(id, 1)}
              isOpenMobile={mobileSurahsOpen}
              onCloseMobile={() => setMobileSurahsOpen(false)}
            />
            <DictionaryView
              surahs={surahs}
              currentSurah={currentSurah}
              surahId={surahId}
              targetAyah={targetAyah}
              page={page}
              versesData={versesData}
              loading={loadingVerses}
              error={versesError}
              languageMode={languageMode}
              onChangeLanguageMode={setLanguageMode}
              urduTranslatorId={urduTranslatorId}
              onChangeUrduTranslator={setUrduTranslatorId}
              showTransliteration={showTransliteration}
              onToggleTransliteration={() => setShowTransliteration((v) => !v)}
              showFullTranslation={showFullTranslation}
              onToggleFullTranslation={() => setShowFullTranslation((v) => !v)}
              isDark={isDark}
              onToggleTheme={() => setIsDark((d) => !d)}
              onSelectSurah={selectSurah}
              onChangePage={handleChangePage}
              onOpenMobileSurahs={() => setMobileSurahsOpen(true)}
              onPlayWord={playWord}
              onToggleVerseAudio={toggleVerse}
              playingWordKey={playingWordKey}
              verseAudioState={verseState}
              reviewCards={reviewCards}
              onAddToReview={handleAddWordToReview}
              bookmarkedVerses={studyStats.bookmarkedVerses}
              onToggleBookmark={handleToggleBookmark}
              masteredLocations={studyStats.masteredLocations}
              onToggleMastered={handleToggleMastered}
              onRetryLoad={() => setReloadNonce((n) => n + 1)}
            />
          </div>
        )}

        {activeView === 'afaal-asma' && (
          <div className="w-full">
            <AfaalAsmaView
              currentSurah={currentSurah}
              versesData={versesData}
              languageMode={languageMode}
              onChangeLanguageMode={setLanguageMode}
              onJumpToLocation={selectSurah}
            />
          </div>
        )}

        {activeView === 'common' && (
          <div className="w-full">
            <CommonWordsView
              languageMode={languageMode}
              onChangeLanguageMode={setLanguageMode}
              onPlayWord={playWord}
              playingWordKey={playingWordKey}
              reviewCards={reviewCards}
              onAddCommonToReview={handleAddCommonToReview}
              onJumpToLocation={selectSurah}
            />
          </div>
        )}

        {activeView === 'quiz' && (
          <div className="w-full">
            <QuizView
              currentSurah={currentSurah}
              versesData={versesData}
              onPlayWord={playWord}
              onAddWordToReview={handleAddQuizWordToReview}
            />
          </div>
        )}

        {(activeView === 'books' ||
          activeView === 'qudoori' ||
          activeView === 'mabadi' ||
          activeView === 'shashi' ||
          activeView === 'kafiyah' ||
          activeView === 'tahzeeb' ||
          activeView === 'tahawiyyah' ||
          activeView === 'nafhat' ||
          activeView === 'muallim') && (
          <div className="w-full">
            <BooksHubView
              activeBook={activeBook}
              onSelectBook={handleSelectBook}
              isDark={isDark}
              onToggleTheme={() => setIsDark((d) => !d)}
              reviewCards={reviewCards}
              onAddWordToReview={handleAddQuizWordToReview}
            />
          </div>
        )}

        {activeView === 'review' && (
          <div className="w-full">
            <ReviewView
              cards={reviewCards}
              stats={studyStats}
              languageMode={languageMode}
              onChangeLanguageMode={setLanguageMode}
              onGradeCard={handleGradeCard}
              onRemoveCard={handleRemoveCard}
              onPlayWord={playWord}
              onJumpToLocation={selectSurah}
            />
          </div>
        )}
      </main>

      <footer className="no-print border-t border-stone-200/80 bg-[#FAF9F6] px-4 py-5 text-center text-xs text-stone-500 dark:border-emerald-900/50 dark:bg-[#0B1913] dark:text-stone-400">
        Hidayah · Word-by-word Quranic vocabulary, Mabadi al-Usul &amp; Mukhtasar al-Qudoori · Progress saved locally
      </footer>
    </div>
  );
}
