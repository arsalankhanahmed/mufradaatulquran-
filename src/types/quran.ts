export type AppView =
  | 'dictionary'
  | 'afaal-asma'
  | 'common'
  | 'quiz'
  | 'books'
  | 'mabadi'
  | 'qudoori'
  | 'shashi'
  | 'kafiyah'
  | 'tahzeeb'
  | 'tahawiyyah'
  | 'nafhat'
  | 'muallim'
  | 'review';

export type LanguageDisplayMode = 'both' | 'urdu' | 'english';

export type UrduTranslatorId = 234 | 54 | 97 | 'taqi_usmani';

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
  category:
    | 'Attributes of Allah'
    | 'Pronouns & Particles'
    | 'Faith & Worship'
    | 'Creation & Cosmos'
    | 'Guidance & Deeds';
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

export interface BilingualText {
  urdu: string;
  english: string;
}

export interface SurahInsights {
  surahId: number;
  shanENuzul: BilingualText;
  tashreehMafhoom: BilingualText;
  khulasahConclusion: BilingualText;
  keyThemes: BilingualText[];
}

export interface NahviBreakdownItem {
  phraseArabic: string;
  roleUrdu: string;
  roleEnglish: string;
  irabDetailUrdu: string;
  irabDetailEnglish: string;
}

export interface SarfiWordItem {
  wordArabic: string;
  root: string;
  bab: string;
  wazn: string;
  wordTypeUrdu: string;
  wordTypeEnglish: string;
  seeghaUrdu: string;
  seeghaEnglish: string;
  derivationNoteUrdu: string;
  derivationNoteEnglish: string;
}

export interface AyahTahqeeq {
  verseKey: string;
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    sentenceTypeEnglish: string;
    summaryUrdu: string;
    summaryEnglish: string;
    breakdown: NahviBreakdownItem[];
  };
  sarfiTahqeeq: {
    words: SarfiWordItem[];
  };
  tashreehMafhoom: {
    mafhoomUrdu: string;
    mafhoomEnglish: string;
    tashreehUrdu: string;
    tashreehEnglish: string;
    lessonUrdu: string;
    lessonEnglish: string;
  };
}

export type UrduTafsirSourceId = '160' | '159';

export interface AyahDarsData {
  verseKey: string;
  coveredVerses: string[];
  urduSourceId: UrduTafsirSourceId;
  urduSourceName: string;
  urduText: string;
  englishSourceName: string;
  englishText: string;
}

export interface MabadiChapter {
  id: string;
  order: string;
  sectionUrdu: string;
  titleArabic: string;
  titleUrdu: string;
  descriptionUrdu: string;
  sampleArabic: string;
}

export interface MabadiWordItem {
  arabic: string;
  urduMeaning: string;
  wordClassUrdu: string;
}

export interface MabadiNahviItem {
  phraseArabic: string;
  roleUrdu: string;
  irabUrdu: string;
}

export interface MabadiSarfiItem {
  wordArabic: string;
  root: string;
  bab: string;
  wazn: string;
  wordTypeUrdu: string;
  seeghaUrdu: string;
  noteUrdu: string;
}

export interface MabadiAnalysis {
  id: string;
  chapterId: string;
  chapterTitleArabic: string;
  chapterTitleUrdu: string;
  createdAt: number;
  arabicText: string;
  words: MabadiWordItem[];
  urduTranslation: string;
  tashreehUrdu: string;
  khulasaUrdu: string;
  conclusionUrdu: string;
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    summaryUrdu: string;
    breakdown: MabadiNahviItem[];
  };
  sarfiTahqeeq: {
    words: MabadiSarfiItem[];
  };
}

export type QudooriCategoryId = 'ibadat' | 'transactions' | 'family' | 'penal_judiciary' | 'ethics_inheritance';

export interface QudooriCategory {
  id: QudooriCategoryId;
  order: string;
  titleArabic: string;
  titleUrdu: string;
  titleEnglish: string;
}

export interface QudooriBab {
  id: string;
  titleArabic: string;
  titleUrdu: string;
  descriptionUrdu: string;
}

export interface QudooriKitab {
  id: string;
  order: string;
  categoryId: QudooriCategoryId;
  titleArabic: string;
  titleUrdu: string;
  descriptionUrdu: string;
  subChapters: QudooriBab[];
}

export interface QudooriWordItem {
  arabic: string;
  urduMeaning: string;
  noteUrdu: string;
}

export interface QudooriLineItem {
  arabicSentence: string;
  urduSentence: string;
}

export interface QudooriMatnParagraph {
  text: string;
  page: number;
  pageEnd: number;
}

export interface QudooriChapterSummary {
  scopeKey: string;
  titleArabic: string;
  titleUrdu: string;
  overviewUrdu: string;
  centralThemeUrdu: string;
  mandatoryRulesUrdu: string[];
  coreConceptsUrdu: string[];
  essentialTakeawaysUrdu: string[];
}

export interface QudooriLesson {
  id: string;
  kitabId: string;
  babId: string | null;
  paragraphIndex?: number;
  titleArabic: string;
  titleUrdu: string;
  sourceMode: 'curriculum' | 'custom';
  createdAt: number;
  arabicText: string;
  words: QudooriWordItem[];
  lineByLineTranslation: QudooriLineItem[];
  commentary: {
    sourcesCitedUrdu: string;
    overviewUrdu: string;
    masailUrdu: string[];
    sharaetUrdu: string[];
    dalailUrdu: string[];
  };
  centralIdeaUrdu?: string;
  summary: {
    khulasaUrdu: string;
    keyPointsUrdu: string[];
  };
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    summaryUrdu: string;
    breakdown: MabadiNahviItem[];
  };
  sarfiTahqeeq: {
    words: MabadiSarfiItem[];
  };
}

export interface ShashiPracticalExample {
  titleUrdu: string;
  classicalExampleUrdu: string;
  modernExampleUrdu: string;
}

export interface ShashiSessionLesson {
  id: string;
  order: string;
  sectionArabic: string;
  sectionUrdu: string;
  titleArabic: string;
  titleUrdu: string;
  topSummary: {
    overviewUrdu: string;
    keyRulesUrdu: string[];
    takeawaysUrdu: string[];
  };
  arabicText: string;
  words: MabadiWordItem[];
  lineByLineTranslation: QudooriLineItem[];
  tashreehUrdu: string;
  referenceNoteUrdu: string;
  centralIdeaUrdu: string;
  practicalExamples: ShashiPracticalExample[];
  conclusionUrdu: string;
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    summaryUrdu: string;
    breakdown: MabadiNahviItem[];
  };
  sarfiTahqeeq: {
    words: MabadiSarfiItem[];
  };
}

export interface KafiyahPracticalExample {
  titleUrdu: string;
  classicalExampleUrdu: string;
  modernExampleUrdu: string;
  tarkeebStepsUrdu: string;
}

export interface KafiyahLesson {
  id: string;
  order: string;
  sectionId: string;
  sectionArabic: string;
  sectionUrdu: string;
  titleArabic: string;
  titleUrdu: string;
  topSummary: {
    overviewUrdu: string;
    centralRuleUrdu: string;
    keyRulesUrdu: string[];
    takeawaysUrdu: string[];
  };
  arabicText: string;
  words: MabadiWordItem[];
  lineByLineTranslation: QudooriLineItem[];
  referenceNoteUrdu: string;
  tashreehUrdu: string;
  conditionsUrdu: string[];
  reasoningUrdu: string;
  exceptionsUrdu: string[];
  centralIdeaUrdu: string;
  practicalExamples: KafiyahPracticalExample[];
  conclusionUrdu: string;
  examTrapsUrdu: string[];
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    summaryUrdu: string;
    breakdown: MabadiNahviItem[];
  };
  sarfiTahqeeq: {
    words: MabadiSarfiItem[];
  };
}

export interface BookWordItem {
  word: string;
  meaningUrdu: string;
  partOfSpeech: string;
  root?: string;
}

export interface BookLineItem {
  arabic: string;
  urdu: string;
}

export interface BookNahviItem {
  token: string;
  roleUrdu: string;
}

export interface BookSarfiItem {
  word: string;
  root: string;
  formUrdu: string;
  noteUrdu: string;
}

export interface BookObjectionItem {
  objectionUrdu: string;
  answerUrdu: string;
}

export interface BookPracticalExample {
  titleUrdu: string;
  classicalExampleUrdu: string;
  modernExampleUrdu: string;
}

export interface SharahTahzeebLesson {
  id: string;
  order: string;
  sectionId: string;
  sectionArabic: string;
  sectionUrdu: string;
  titleArabic: string;
  titleUrdu: string;
  topSummary: {
    overviewUrdu: string;
    centralRuleUrdu: string;
    keyPointsUrdu: string[];
    bridgeFromTaisirUrdu: string;
  };
  arabicText: string;
  words: BookWordItem[];
  lineByLineTranslation: BookLineItem[];
  referenceNoteUrdu: string;
  tashreehUrdu: string;
  taisirBridgeUrdu: string;
  objections: BookObjectionItem[];
  practicalExamples: BookPracticalExample[];
  centralIdeaUrdu: string;
  conclusionUrdu: string;
  examTrapsUrdu: string[];
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    summaryUrdu: string;
    breakdown: BookNahviItem[];
  };
  sarfiTahqeeq: {
    words: BookSarfiItem[];
  };
}

export interface TahawiyyahPointItem {
  number: number;
  arabicText: string;
  urduTranslation: string;
  simpleExplanationUrdu: string;
}

export interface TahawiyyahLesson {
  id: string;
  order: string;
  pointRange: string;
  sectionId: string;
  sectionArabic: string;
  sectionUrdu: string;
  titleArabic: string;
  titleUrdu: string;
  topSummary: {
    overviewUrdu: string;
    centralRuleUrdu: string;
    keyPointsUrdu: string[];
    takeawayUrdu: string;
  };
  arabicText: string;
  words: BookWordItem[];
  points: TahawiyyahPointItem[];
  lineByLineTranslation: BookLineItem[];
  referenceNoteUrdu: string;
  tashreehUrdu: string;
  clarificationsUrdu: string[];
  practicalExamples: BookPracticalExample[];
  centralIdeaUrdu: string;
  conclusionUrdu: string;
  examTrapsUrdu: string[];
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    summaryUrdu: string;
    breakdown: BookNahviItem[];
  };
  sarfiTahqeeq: {
    words: BookSarfiItem[];
  };
}

export interface NafhatWordItem {
  word: string;
  meaningUrdu: string;
  partOfSpeech: string;
  root?: string;
  formDetailUrdu: string;
}

export interface NafhatLesson {
  id: string;
  order: string;
  sectionId: string;
  sectionArabic: string;
  sectionUrdu: string;
  genre: 'prose' | 'poetry' | 'proverb' | 'history';
  titleArabic: string;
  titleUrdu: string;
  topSummary: {
    overviewUrdu: string;
    centralMoralUrdu: string;
    keyPointsUrdu: string[];
  };
  arabicText: string;
  words: NafhatWordItem[];
  literalTranslationUrdu: string;
  idiomaticTranslationUrdu: string;
  lineByLineTranslation: BookLineItem[];
  historicalContextUrdu: string;
  literaryExplanationUrdu: string;
  centralIdeaUrdu: string;
  moralLessonUrdu: string;
  examTrapsUrdu: string[];
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    summaryUrdu: string;
    tarkeebNoteUrdu: string;
    breakdown: BookNahviItem[];
  };
  sarfiTahqeeq: {
    words: BookSarfiItem[];
  };
}

export interface MuallimWordItem {
  word: string;
  meaningUrdu: string;
  partOfSpeech: string;
  root?: string;
  usageNoteUrdu: string;
}

export interface MuallimExerciseItem {
  urduPrompt: string;
  arabicAnswer: string;
  hintUrdu: string;
}

export interface MuallimLesson {
  id: string;
  order: string;
  sectionId: string;
  sectionArabic: string;
  sectionUrdu: string;
  titleArabic: string;
  titleUrdu: string;
  topSummary: {
    overviewUrdu: string;
    centralRuleUrdu: string;
    keyPointsUrdu: string[];
  };
  arabicText: string;
  words: MuallimWordItem[];
  literalTranslationUrdu: string;
  idiomaticTranslationUrdu: string;
  lineByLineTranslation: BookLineItem[];
  ruleExplanationUrdu: string;
  translationExercises: MuallimExerciseItem[];
  centralIdeaUrdu: string;
  examTrapsUrdu: string[];
  nahviTarkeeb: {
    sentenceTypeUrdu: string;
    summaryUrdu: string;
    breakdown: BookNahviItem[];
  };
  sarfiTahqeeq: {
    words: BookSarfiItem[];
  };
}


