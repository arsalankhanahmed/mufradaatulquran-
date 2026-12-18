import type { AyahTahqeeq, QuranVerse, Surah, SurahInsights } from '../types/quran';

const INSIGHTS_STORAGE_PREFIX = 'mufradaat_surah_insights_v1_';
const TAHQEEQ_STORAGE_PREFIX = 'mufradaat_ayah_tahqeeq_v1_';

const insightsMemCache = new Map<number, SurahInsights>();
const tahqeeqMemCache = new Map<string, AyahTahqeeq>();

// Instant pre-seeded scholarly data for Surah Al-Fatiha (Surah 1) and Ayah 1:1
const SEEDED_SURAH_1_INSIGHTS: SurahInsights = {
  surahId: 1,
  shanENuzul: {
    urdu: 'سورہ فاتحہ ابتدائی مکی سورتوں میں سے ہے اور مستند روایات کے مطابق یہ پہلی مکمل سورت ہے جو نبی کریم ﷺ پر نازل ہوئی۔ اسے قرآن کا مقدمہ، ام الکتاب اور سبع مثانی کہا جاتا ہے۔ یہ بندے اور اللہ کے درمیان مناجات اور دعا کی صورت میں نازل کی گئی۔',
    english:
      'Surah Al-Fatihah is among the earliest Makkan revelations and, according to authentic narrations, the first complete Surah revealed to the Prophet Muhammad (peace be upon him). Known as Umm al-Kitab (Mother of the Book) and As-Sab al-Mathani, it serves as the opening preface and a taught prayer between the servant and Allah.',
  },
  tashreehMafhoom: {
    urdu: 'اس سورت کا بنیادی مضمون یہ ہے کہ اگر انسان قرآنِ مجید سے حقیقی ہدایت حاصل کرنا چاہتا ہے تو پہلے اپنے رب کی حمد و ثنا، ربوبیت، رحمت اور آخرت کی جزا و سزا کا اقرار کرے، صرف اسی کی عبادت و استعانت کا عہد کرے اور پھر خالص دل سے صراطِ مستقیم کی دعا مانگے۔',
    english:
      'The Surah establishes the spiritual posture required to benefit from the Quran: praising Allah as Lord of all worlds, recognizing His boundless mercy and sovereignty over the Day of Judgment, pledging exclusive worship and reliance upon Him, and earnestly supplicating for guidance to the straight path.',
  },
  khulasahConclusion: {
    urdu: 'سورہ فاتحہ پورے قرآن کا خلاصہ ہے۔ اس کا نتیجہ یہ ہے کہ توحید، رسالت، آخرت اور عملِ صالح کی تمام تعلیمات اسی دعا کے گرد گھومتی ہیں؛ انسان اللہ سے ہدایت مانگتا ہے اور پورا قرآن اس دعا کا عملی جواب ہے۔',
    english:
      'Al-Fatihah summarizes the entire Quran in seven verses: belief in Tawhid, divine mercy, accountability in the Hereafter, exclusive devotion, and seeking steadfast guidance—to which the rest of the Quran serves as Allah’s comprehensive answer.',
  },
  keyThemes: [
    { urdu: 'توحیدِ ربوبیت و الوہیت', english: 'Oneness of Allah in Lordship & Worship' },
    { urdu: 'رحمتِ الٰہی اور روزِ جزا', english: 'Divine Mercy & Accountability' },
    { urdu: 'صراطِ مستقیم کی دعا', english: 'Supplication for the Straight Path' },
  ],
};

const SEEDED_AYAH_1_1_TAHQEEQ: AyahTahqeeq = {
  verseKey: '1:1',
  nahviTarkeeb: {
    sentenceTypeUrdu: 'جار و مجرور متعلقِ فعل محذوف (جملہ فعلیہ یا اسمیہ مقدر)',
    sentenceTypeEnglish: 'Prepositional Phrase attached to an implied verb ("I begin")',
    summaryUrdu:
      '«بِسْمِ» جار و مجرور ہے اور آگے اسمِ جلالت «اللّٰهِ» مضاف الیہ ہے، جبکہ «الرَّحْمٰنِ» اور «الرَّحِيمِ» لفظِ اللّٰہ کی دو صفات ہیں۔ پورا مرکب محذوف فعل «أَبْدَأُ» (میں شروع کرتا ہوں) کے متعلق ہے۔',
    summaryEnglish:
      'Bi-smi is a prepositional phrase (Jar-Majrur) functioning as Mudaf to the noun Allah (Mudaf Ilayh). Ar-Rahman and Ar-Rahim are two adjectives (Sifat) qualifying Allah, all attached to an implied verb "I begin".',
    breakdown: [
      {
        phraseArabic: 'بِسْمِ',
        roleUrdu: 'جار و مجرور (اور مضاف)',
        roleEnglish: 'Preposition + Genitive Noun (Mudaf)',
        irabDetailUrdu: 'بِ حرفِ جر، اِسْمِ مجرور بالکسرہ اور مضاف',
        irabDetailEnglish: 'Ba is a preposition; ismi is in the genitive case (majrur with kasrah)',
      },
      {
        phraseArabic: 'ٱللَّهِ',
        roleUrdu: 'مضاف الیہ (اور موصوف)',
        roleEnglish: 'Possessive Complement (Mudaf Ilayh & Mawsuf)',
        irabDetailUrdu: 'لفظِ جلالت مضاف الیہ ہونے کی وجہ سے مجرور بالکسرہ',
        irabDetailEnglish: 'Genitive case (majrur) as Mudaf Ilayh',
      },
      {
        phraseArabic: 'ٱلرَّحْمَـٰنِ',
        roleUrdu: 'صفتِ اول',
        roleEnglish: 'First Adjective (Sifah 1)',
        irabDetailUrdu: 'موصوف کی اتباع میں مجرور بالکسرہ',
        irabDetailEnglish: 'Genitive case following Allah in case and definiteness',
      },
      {
        phraseArabic: 'ٱلرَّحِيمِ',
        roleUrdu: 'صفتِ ثانی',
        roleEnglish: 'Second Adjective (Sifah 2)',
        irabDetailUrdu: 'موصوف کی اتباع میں مجرور بالکسرہ',
        irabDetailEnglish: 'Genitive case following Allah in case and definiteness',
      },
    ],
  },
  sarfiTahqeeq: {
    words: [
      {
        wordArabic: 'بِسْمِ',
        root: 'س م و',
        bab: 'نصر / اسم جامد الاصل',
        wazn: 'اِفْع (أصل: سِمْو)',
        wordTypeUrdu: 'حرفِ جر + اسم مفرد',
        wordTypeEnglish: 'Preposition + Singular Noun',
        seeghaUrdu: 'واحد مذکر (ہمزہ وصل لکھنے میں ساقط)',
        seeghaEnglish: 'Singular masculine noun prefixed with Ba',
        derivationNoteUrdu: 'مادہ س-م-و (بلندی یا علامت) سے مشتق؛ کثرتِ استعمال سے بسم اللہ میں الف گر جاتا ہے۔',
        derivationNoteEnglish: 'Derived from S-M-W (elevation/sign); alif al-wasl drops in writing in Bismillah.',
      },
      {
        wordArabic: 'ٱللَّهِ',
        root: 'أ ل ه',
        bab: 'علمِ ذات',
        wazn: 'فَعَال (أصل: اِلَاه)',
        wordTypeUrdu: 'اسمِ ذاتِ باری تعالیٰ',
        wordTypeEnglish: 'Proper Divine Name',
        seeghaUrdu: 'اسمِ جلالت (واحد، معرفہ)',
        seeghaEnglish: 'Definite Proper Noun of the Almighty',
        derivationNoteUrdu: 'اصل «الإلاه» تھا، ہمزہ حذف ہو کر لام میں ادغام ہوا جو تعظیم کے لیے ہے۔',
        derivationNoteEnglish: 'Originates from al-Ilah (the One worthy of worship) with hamzah elided.',
      },
      {
        wordArabic: 'ٱلرَّحْمَـٰنِ',
        root: 'ر ح م',
        bab: 'سمع (رَحِمَ یَرْحَمُ)',
        wazn: 'فَعْلَان',
        wordTypeUrdu: 'صفتِ مشبہ (مبالغہ)',
        wordTypeEnglish: 'Intensive Adjective (Sifah Mushabbahah)',
        seeghaUrdu: 'واحد مذکر، صیغہ مبالغہ',
        seeghaEnglish: 'Intensive pattern denoting all-encompassing mercy',
        derivationNoteUrdu: 'وزنِ فَعْلَان وسعت اور ہمہ گیری پر دلالت کرتا ہے یعنی دنیا میں سب پر رحم کرنے والا۔',
        derivationNoteEnglish: 'The fa‘lan pattern expresses vast, immediate, all-encompassing mercy.',
      },
      {
        wordArabic: 'ٱلرَّحِيمِ',
        root: 'ر ح م',
        bab: 'سمع (رَحِمَ یَرْحَمُ)',
        wazn: 'فَعِيل',
        wordTypeUrdu: 'صفتِ مشبہ (دوام)',
        wordTypeEnglish: 'Permanent Intensive Adjective',
        seeghaUrdu: 'واحد مذکر، صیغہ صفت',
        seeghaEnglish: 'Continuous/permanent attribute pattern (fa‘il)',
        derivationNoteUrdu: 'وزنِ فَعِيل دوام اور تسلسل کو ظاہر کرتا ہے یعنی ہمیشہ اور خاص طور پر رحم فرمانے والا۔',
        derivationNoteEnglish: 'The fa‘il pattern signifies perpetual, enduring mercy.',
      },
    ],
  },
  tashreehMafhoom: {
    mafhoomUrdu:
      'میں اللہ کے بابرکت نام سے آغاز کرتا ہوں جو بے حد رحمت والا اور ہمیشہ رحم فرمانے والا ہے۔',
    mafhoomEnglish:
      'I begin in the blessed name of Allah, whose mercy encompasses all creation and endures forever.',
    tashreehUrdu:
      'قرآن کی ہر سورت (سوائے سورہ توبہ) کا آغاز بسم اللہ سے ہوتا ہے تاکہ مومن ہر کام اللہ کے نام، اس کی توفیق اور اس کی رحمت کی امید کے ساتھ شروع کرے۔ الرحمن میں رحمت کی وسعت اور الرحیم میں رحمت کے تسلسل کا بیان ہے۔',
    tashreehEnglish:
      'Every Surah (except At-Tawbah) opens with Bismillah to root every action in awareness of Allah, seeking His blessing and guidance. Ar-Rahman highlights the vastness of His mercy across creation, while Ar-Rahim emphasizes its constancy especially toward believers.',
    lessonUrdu: 'ہر جائز کام اللہ کا نام لے کر اور اس کی رحمت پر بھروسہ کرتے ہوئے شروع کرنا چاہیے۔',
    lessonEnglish: 'Begin every worthwhile endeavor invoking Allah’s name and relying on His mercy.',
  },
};

insightsMemCache.set(1, SEEDED_SURAH_1_INSIGHTS);
tahqeeqMemCache.set('1:1', SEEDED_AYAH_1_1_TAHQEEQ);

let allSurahInsightsPromise: Promise<Record<string, SurahInsights>> | null = null;

async function getAllPreloadedSurahInsights(): Promise<Record<string, SurahInsights>> {
  if (!allSurahInsightsPromise) {
    allSurahInsightsPromise = import('../data/surahInsightsAll.json')
      .then((mod) => (mod.default || mod) as Record<string, SurahInsights>)
      .catch(() => ({}));
  }
  return allSurahInsightsPromise;
}

export async function fetchSurahInsights(surah: Surah): Promise<SurahInsights> {
  const mem = insightsMemCache.get(surah.id);
  if (mem) return mem;

  try {
    const raw = localStorage.getItem(`${INSIGHTS_STORAGE_PREFIX}${surah.id}`);
    if (raw) {
      const parsed = JSON.parse(raw) as SurahInsights;
      insightsMemCache.set(surah.id, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }

  // Instant preloaded study guide for all 114 Surahs (zero API quota wait)
  const preloadedMap = await getAllPreloadedSurahInsights();
  const preloaded = preloadedMap[String(surah.id)];
  if (preloaded && preloaded.shanENuzul?.urdu && preloaded.tashreehMafhoom?.urdu) {
    insightsMemCache.set(surah.id, preloaded);
    return preloaded;
  }

  const res = await fetch('/api/surah-insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      surahId: surah.id,
      nameSimple: surah.nameSimple,
      nameArabic: surah.nameArabic,
      translatedName: surah.translatedName,
      revelationPlace: surah.revelationPlace,
      versesCount: surah.versesCount,
    }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Failed to load Surah insights');
  }

  const data = (await res.json()) as SurahInsights;
  insightsMemCache.set(surah.id, data);
  try {
    localStorage.setItem(`${INSIGHTS_STORAGE_PREFIX}${surah.id}`, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
  return data;
}

export async function fetchAyahTahqeeq(verse: QuranVerse): Promise<AyahTahqeeq> {
  const mem = tahqeeqMemCache.get(verse.verseKey);
  if (mem) return mem;

  try {
    const raw = localStorage.getItem(`${TAHQEEQ_STORAGE_PREFIX}${verse.verseKey}`);
    if (raw) {
      const parsed = JSON.parse(raw) as AyahTahqeeq;
      tahqeeqMemCache.set(verse.verseKey, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }

  const realWords = verse.words.filter((w) => w.charType === 'word');
  const arabicText = realWords.map((w) => w.textUthmani).join(' ');

  const res = await fetch('/api/ayah-tahqeeq', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      verseKey: verse.verseKey,
      arabicText,
      englishTranslation: verse.englishTranslation,
      urduTranslation: verse.urduTranslation,
      words: realWords.map((w) => ({
        arabic: w.textUthmani,
        english: w.englishTranslation,
        urdu: w.urduTranslation,
      })),
    }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Failed to load Nahvi & Sarfi Tahqeeq');
  }

  const data = (await res.json()) as AyahTahqeeq;
  tahqeeqMemCache.set(verse.verseKey, data);
  try {
    localStorage.setItem(`${TAHQEEQ_STORAGE_PREFIX}${verse.verseKey}`, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
  return data;
}
