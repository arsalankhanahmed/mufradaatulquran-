export type AppView = 'dictionary' | 'common' | 'quiz' | 'review';

export type LanguageDisplayMode = 'both' | 'urdu' | 'english';

export type UrduTranslatorId = 234 | 54 | 97;

export interface Surah {
  id: number;
  nameSimple: string;
  nameArabic: string;
  translatedName: string;
  revelationPlace: 'makkah' | 'madinah' | string;
  versesCount: number;
  bismillahPre: boolean;
}

export interface QuranWord {
  id: number;
  position: number;
  location: string; // e.g. "1:1:1"
  charType: 'word' | 'end' | string;
  textUthmani: string;
  transliteration: string;
  englishTranslation: string;
  urduTranslation: string;
  audioUrl: string | null; // relative path like "wbw/001_001_001.mp3"
}

export interface AudioSegment {
  wordPosition: number;
  startMs: number;
  endMs: number;
}

export interface QuranVerse {
  id: number;
  verseNumber: number;
  verseKey: string; // e.g. "1:1"
  juzNumber: number;
  pageNumber: number;
  words: QuranWord[];
  englishTranslation: string;
  urduTranslation: string;
  audioUrl: string | null; // relative path like "Alafasy/mp3/001001.mp3"
  audioSegments: AudioSegment[];
}

export interface PaginatedVerses {
  verses: QuranVerse[];
  totalPages: number;
  currentPage: number;
  totalRecords: number;
}

export interface CommonWordEntry {
  id: string;
  arabic: string;
  transliteration: string;
  root: string;
  frequency: number;
  english: string;
  urdu: string;
  category: 'Attributes of Allah' | 'Pronouns & Particles' | 'Faith & Worship' | 'Creation & Cosmos' | 'Guidance & Deeds';
  sampleLocation: string; // "surah:ayah:word"
  audioPath: string; // "wbw/SSS_AAA_WWW.mp3"
}

export interface ReviewCard {
  id: string; // location e.g. "1:1:1" or common id
  arabic: string;
  transliteration: string;
  english: string;
  urdu: string;
  location: string;
  surahId?: number;
  verseNumber?: number;
  audioUrl: string | null;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewAt: number; // epoch ms
  lastReviewedAt?: number;
}

export interface StudyStats {
  reviewedToday: number;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  masteredLocations: string[];
  bookmarkedVerses: string[];
}
