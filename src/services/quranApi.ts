import type {
  AudioSegment,
  PaginatedVerses,
  QuranVerse,
  QuranWord,
  Surah,
  UrduTranslatorId,
} from '../types/quran';

const API_BASE = 'https://api.quran.com/api/v4';
const WORD_AUDIO_CDN = 'https://audio.qurancdn.com/';
const VERSE_AUDIO_CDN = 'https://verses.quran.com/';

const CHAPTERS_CACHE_KEY = 'mufradaat_chapters_v1';
const verseCache = new Map<string, PaginatedVerses>();
const taqiUsmaniCache = new Map<number, Map<number, string>>();

export const URDU_TRANSLATORS: { id: UrduTranslatorId; name: string; labelUrdu: string }[] = [
  { id: 'taqi_usmani', name: 'Mufti Taqi Usmani (Aasan Tarjuma)', labelUrdu: 'مفتی محمد تقی عثمانی' },
  { id: 234, name: 'Fatah Muhammad Jalandhari', labelUrdu: 'فتح محمد جالندھری' },
  { id: 54, name: 'Maulana Muhammad Junagarhi', labelUrdu: 'مولانا محمد جوناگڑھی' },
  { id: 97, name: "Tafheem e Qur'an — Maududi", labelUrdu: 'تفہیم القرآن — مودودی' },
];

async function fetchTaqiUsmaniSurah(surahId: number): Promise<Map<number, string>> {
  const cached = taqiUsmaniCache.get(surahId);
  if (cached) return cached;

  const res = await fetch(
    `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/urd-muhammadtaqiusm/${surahId}.json`,
  );
  if (!res.ok) {
    throw new Error(`Could not load Mufti Taqi Usmani translation for Surah ${surahId}`);
  }
  const data = (await res.json()) as { chapter?: { verse: number; text: string }[] };
  const map = new Map<number, string>();
  for (const item of data.chapter || []) {
    map.set(Number(item.verse), String(item.text || '').trim());
  }
  taqiUsmaniCache.set(surahId, map);
  return map;
}

export function getWordAudioUrl(audioPath: string | null): string | null {
  if (!audioPath) return null;
  if (audioPath.startsWith('http')) return audioPath;
  return `${WORD_AUDIO_CDN}${audioPath}`;
}

export function getVerseAudioUrl(audioPath: string | null): string | null {
  if (!audioPath) return null;
  if (audioPath.startsWith('http')) return audioPath;
  return `${VERSE_AUDIO_CDN}${audioPath}`;
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<sup[^>]*>.*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchChapters(): Promise<Surah[]> {
  try {
    const cached = localStorage.getItem(CHAPTERS_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as Surah[];
      if (Array.isArray(parsed) && parsed.length === 114) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read failures
  }

  const res = await fetch(`${API_BASE}/chapters?language=en`);
  if (!res.ok) {
    throw new Error('Failed to load Surahs from Quran API');
  }
  const data = await res.json();
  const chapters: Surah[] = (data.chapters || []).map((c: Record<string, unknown>) => ({
    id: Number(c.id),
    nameSimple: String(c.name_simple ?? ''),
    nameArabic: String(c.name_arabic ?? ''),
    translatedName: String((c.translated_name as Record<string, unknown>)?.name ?? ''),
    revelationPlace: String(c.revelation_place ?? ''),
    versesCount: Number(c.verses_count ?? 0),
    bismillahPre: Boolean(c.bismillah_pre),
  }));

  try {
    localStorage.setItem(CHAPTERS_CACHE_KEY, JSON.stringify(chapters));
  } catch {
    // Ignore quota errors
  }

  return chapters;
}

interface RawWord {
  id: number;
  position: number;
  audio_url: string | null;
  char_type_name: string;
  location: string;
  text_uthmani?: string;
  text?: string;
  translation?: { text?: string };
  transliteration?: { text?: string };
}

interface RawVerse {
  id: number;
  verse_number: number;
  verse_key: string;
  juz_number: number;
  page_number: number;
  words: RawWord[];
  translations?: { resource_id: number; text: string }[];
  audio?: {
    url: string | null;
    segments?: [number, number, number][];
  };
}

export async function fetchSurahVerses(
  surahId: number,
  page = 1,
  perPage = 25,
  urduTranslatorId: UrduTranslatorId = 'taqi_usmani',
): Promise<PaginatedVerses> {
  const cacheKey = `${surahId}:${page}:${perPage}:${urduTranslatorId}`;
  const cached = verseCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const isTaqiUsmani = urduTranslatorId === 'taqi_usmani';
  const enUrl = `${API_BASE}/verses/by_chapter/${surahId}?words=true&language=en&translations=20&audio=7&word_fields=verse_id,location,text_uthmani&per_page=${perPage}&page=${page}`;
  const urUrl = isTaqiUsmani
    ? `${API_BASE}/verses/by_chapter/${surahId}?words=true&language=ur&word_fields=verse_id,location,text_uthmani&per_page=${perPage}&page=${page}`
    : `${API_BASE}/verses/by_chapter/${surahId}?words=true&language=ur&translations=${urduTranslatorId}&word_fields=verse_id,location,text_uthmani&per_page=${perPage}&page=${page}`;

  const [enRes, urRes, taqiMap] = await Promise.all([
    fetch(enUrl),
    fetch(urUrl),
    isTaqiUsmani ? fetchTaqiUsmaniSurah(surahId) : Promise.resolve(null),
  ]);
  if (!enRes.ok || !urRes.ok) {
    throw new Error(`Could not load Surah ${surahId} verses`);
  }

  const [enData, urData] = await Promise.all([enRes.json(), urRes.json()]);
  const enVerses: RawVerse[] = enData.verses || [];
  const urVerses: RawVerse[] = urData.verses || [];

  const urVerseByNumber = new Map<number, RawVerse>();
  for (const uv of urVerses) {
    urVerseByNumber.set(uv.verse_number, uv);
  }

  const mergedVerses: QuranVerse[] = enVerses.map((ev) => {
    const uv = urVerseByNumber.get(ev.verse_number);
    const urWordMap = new Map<number, RawWord>();
    if (uv?.words) {
      for (const uw of uv.words) {
        urWordMap.set(uw.position, uw);
      }
    }

    const words: QuranWord[] = (ev.words || []).map((ew) => {
      const uw = urWordMap.get(ew.position);
      return {
        id: ew.id,
        position: ew.position,
        location: ew.location,
        charType: ew.char_type_name,
        textUthmani: ew.text_uthmani || ew.text || '',
        transliteration: ew.transliteration?.text || '',
        englishTranslation: ew.translation?.text || '',
        urduTranslation: uw?.translation?.text || '',
        audioUrl: ew.audio_url || null,
      };
    });

    const enFull = ev.translations?.find((t) => t.resource_id === 20)?.text || ev.translations?.[0]?.text || '';
    const urFull = isTaqiUsmani
      ? taqiMap?.get(ev.verse_number) || ''
      : uv?.translations?.find((t) => t.resource_id === urduTranslatorId)?.text ||
        uv?.translations?.[0]?.text ||
        '';

    const audioSegments: AudioSegment[] = (ev.audio?.segments || [])
      .filter((seg) => Array.isArray(seg) && seg.length >= 3)
      .map((seg) => ({
        wordPosition: Number(seg[0]),
        startMs: Number(seg[1]),
        endMs: Number(seg[2]),
      }));

    return {
      id: ev.id,
      verseNumber: ev.verse_number,
      verseKey: ev.verse_key,
      juzNumber: ev.juz_number,
      pageNumber: ev.page_number,
      words,
      englishTranslation: stripHtmlTags(enFull),
      urduTranslation: stripHtmlTags(urFull),
      audioUrl: ev.audio?.url || null,
      audioSegments,
    };
  });

  const pagination = enData.pagination || {};
  const result: PaginatedVerses = {
    verses: mergedVerses,
    totalPages: Number(pagination.total_pages || 1),
    currentPage: Number(pagination.current_page || page),
    totalRecords: Number(pagination.total_records || mergedVerses.length),
  };

  verseCache.set(cacheKey, result);
  return result;
}
