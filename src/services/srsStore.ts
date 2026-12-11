import type { ReviewCard, StudyStats } from '../types/quran';

const CARDS_KEY = 'mufradaat_srs_cards_v1';
const STATS_KEY = 'mufradaat_study_stats_v1';

const STARTER_CARDS: ReviewCard[] = [
  {
    id: '1:1:1',
    arabic: 'بِسْمِ',
    transliteration: "bis'mi",
    english: 'In (the) name',
    urdu: 'ساتھ نام',
    location: '1:1:1',
    surahId: 1,
    verseNumber: 1,
    audioUrl: 'wbw/001_001_001.mp3',
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: 0,
  },
  {
    id: '1:1:3',
    arabic: 'ٱلرَّحْمَـٰنِ',
    transliteration: 'l-raḥmāni',
    english: 'the Most Gracious',
    urdu: 'جو بے حد مہربان ہے',
    location: '1:1:3',
    surahId: 1,
    verseNumber: 1,
    audioUrl: 'wbw/001_001_003.mp3',
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: 0,
  },
  {
    id: '1:2:1',
    arabic: 'ٱلْحَمْدُ',
    transliteration: 'al-ḥamdu',
    english: 'All praises and thanks',
    urdu: 'سب تعریف',
    location: '1:2:1',
    surahId: 1,
    verseNumber: 2,
    audioUrl: 'wbw/001_002_001.mp3',
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: 0,
  },
  {
    id: '1:2:3',
    arabic: 'رَبِّ',
    transliteration: 'rabbi',
    english: '(the) Lord',
    urdu: 'رب ہے',
    location: '1:2:3',
    surahId: 1,
    verseNumber: 2,
    audioUrl: 'wbw/001_002_003.mp3',
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: 0,
  },
  {
    id: '1:6:1',
    arabic: 'ٱهْدِنَا',
    transliteration: "ih'dinā",
    english: 'Guide us',
    urdu: 'دکھا ہمیں',
    location: '1:6:1',
    surahId: 1,
    verseNumber: 6,
    audioUrl: 'wbw/001_006_001.mp3',
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: 0,
  },
  {
    id: '1:6:2',
    arabic: 'ٱلصِّرَٰطَ',
    transliteration: 'l-ṣirāṭa',
    english: '(to) the path',
    urdu: 'راستہ',
    location: '1:6:2',
    surahId: 1,
    verseNumber: 6,
    audioUrl: 'wbw/001_006_002.mp3',
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: 0,
  },
];

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadReviewCards(): ReviewCard[] {
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    if (!raw) {
      localStorage.setItem(CARDS_KEY, JSON.stringify(STARTER_CARDS));
      return STARTER_CARDS;
    }
    const parsed = JSON.parse(raw) as ReviewCard[];
    return Array.isArray(parsed) ? parsed : STARTER_CARDS;
  } catch {
    return STARTER_CARDS;
  }
}

export function saveReviewCards(cards: ReviewCard[]): void {
  try {
    localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
  } catch {
    // Ignore storage errors
  }
}

export function addCardToReview(
  cards: ReviewCard[],
  item: Omit<ReviewCard, 'intervalDays' | 'easeFactor' | 'repetitions' | 'nextReviewAt'>,
): ReviewCard[] {
  if (cards.some((c) => c.id === item.id)) {
    return cards;
  }
  const newCard: ReviewCard = {
    ...item,
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: Date.now(),
  };
  const updated = [newCard, ...cards];
  saveReviewCards(updated);
  return updated;
}

export function removeCardFromReview(cards: ReviewCard[], cardId: string): ReviewCard[] {
  const updated = cards.filter((c) => c.id !== cardId);
  saveReviewCards(updated);
  return updated;
}

// SM-2 spaced repetition grade: 1=Again, 2=Hard, 3=Good, 4=Easy
export function gradeReviewCard(cards: ReviewCard[], cardId: string, grade: 1 | 2 | 3 | 4): ReviewCard[] {
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;

  const updated = cards.map((card) => {
    if (card.id !== cardId) return card;

    let repetitions = card.repetitions;
    let intervalDays = card.intervalDays;
    let easeFactor = card.easeFactor;

    if (grade === 1) {
      repetitions = 0;
      intervalDays = 0;
    } else {
      repetitions += 1;
      if (repetitions === 1) {
        intervalDays = grade === 2 ? 1 : grade === 3 ? 1 : 3;
      } else if (repetitions === 2) {
        intervalDays = grade === 2 ? 3 : grade === 3 ? 6 : 8;
      } else {
        const multiplier = grade === 2 ? 1.2 : grade === 3 ? easeFactor : easeFactor * 1.3;
        intervalDays = Math.max(1, Math.round(intervalDays * multiplier));
      }

      if (grade === 2) easeFactor = Math.max(1.3, easeFactor - 0.15);
      if (grade === 4) easeFactor = Math.min(2.8, easeFactor + 0.1);
    }

    const nextReviewAt = grade === 1 ? now + 60 * 1000 : now + intervalDays * DAY_MS;

    return {
      ...card,
      repetitions,
      intervalDays,
      easeFactor,
      nextReviewAt,
      lastReviewedAt: now,
    };
  });

  saveReviewCards(updated);
  return updated;
}

export function loadStudyStats(): StudyStats {
  const today = getTodayStr();
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) {
      return {
        reviewedToday: 0,
        streakDays: 1,
        lastStudyDate: today,
        masteredLocations: [],
        bookmarkedVerses: [],
      };
    }
    const parsed = JSON.parse(raw) as StudyStats;
    if (parsed.lastStudyDate !== today) {
      return {
        ...parsed,
        reviewedToday: 0,
      };
    }
    return parsed;
  } catch {
    return {
      reviewedToday: 0,
      streakDays: 1,
      lastStudyDate: today,
      masteredLocations: [],
      bookmarkedVerses: [],
    };
  }
}

export function saveStudyStats(stats: StudyStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export function recordReviewAction(stats: StudyStats): StudyStats {
  const today = getTodayStr();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  let streakDays = stats.streakDays;
  if (stats.lastStudyDate !== today) {
    streakDays = stats.lastStudyDate === yesterday ? stats.streakDays + 1 : 1;
  }

  const next: StudyStats = {
    ...stats,
    reviewedToday: stats.lastStudyDate === today ? stats.reviewedToday + 1 : 1,
    streakDays,
    lastStudyDate: today,
  };
  saveStudyStats(next);
  return next;
}
