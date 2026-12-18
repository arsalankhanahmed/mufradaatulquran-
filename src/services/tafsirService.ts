import type { AyahDarsData, UrduTafsirSourceId } from '../types/quran';

const API_BASE = 'https://api.quran.com/api/v4';
const STORAGE_PREFIX = 'mufradaat_ayah_dars_v1_';

export const URDU_TAFSIR_SOURCES: Array<{
  id: UrduTafsirSourceId;
  name: string;
  labelUrdu: string;
}> = [
  { id: '160', name: 'Tafsir Ibn Kathir', labelUrdu: 'تفسیر ابنِ کثیر' },
  { id: '159', name: 'Bayan ul Quran (Thanvi)', labelUrdu: 'تفسیر بیان القرآن (تھانویؒ)' },
];

const memCache = new Map<string, AyahDarsData>();
const inFlight = new Map<string, Promise<AyahDarsData>>();

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&rsquo;/gi, '’')
    .replace(/&lsquo;/gi, '‘')
    .replace(/&rdquo;/gi, '”')
    .replace(/&ldquo;/gi, '“')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\u00a0/g, ' ');
}

function cleanTafsirHtml(rawHtml: string): string {
  const normalized = String(rawHtml || '')
    .replace(/<\/p>\s*(<span[^>]*>[\s\S]*?<\/span>)\s*<p[^>]*>/gi, ' $1 ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  return decodeHtmlEntities(normalized)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');
}

interface RawByAyahResponse {
  tafsir?: {
    verses?: Record<string, unknown>;
    resource_name?: string;
    translated_name?: { name?: string };
    text?: string;
  };
}

async function fetchSingleTafsir(
  resourceId: string,
  verseKey: string,
): Promise<{ text: string; sourceName: string; covered: string[] }> {
  const res = await fetch(`${API_BASE}/tafsirs/${resourceId}/by_ayah/${verseKey}`);
  if (!res.ok) {
    throw new Error(`Could not load Tafsir ${resourceId} for ${verseKey}`);
  }
  const json = (await res.json()) as RawByAyahResponse;
  const text = cleanTafsirHtml(json.tafsir?.text || '');
  const sourceName =
    json.tafsir?.translated_name?.name || json.tafsir?.resource_name || 'Tafsir';
  const covered = Object.keys(json.tafsir?.verses || {});
  return {
    text,
    sourceName,
    covered: covered.length > 0 ? covered : [verseKey],
  };
}

export function getCachedAyahDars(
  verseKey: string,
  urduSourceId: UrduTafsirSourceId,
): AyahDarsData | null {
  const key = `${urduSourceId}:${verseKey}`;
  const mem = memCache.get(key);
  if (mem) return mem;

  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (raw) {
      const parsed = JSON.parse(raw) as AyahDarsData;
      memCache.set(key, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage read failure
  }
  return null;
}

export async function fetchAyahDars(
  verseKey: string,
  urduSourceId: UrduTafsirSourceId = '160',
): Promise<AyahDarsData> {
  const existing = getCachedAyahDars(verseKey, urduSourceId);
  if (existing) return existing;

  const flightKey = `${urduSourceId}:${verseKey}`;
  const pending = inFlight.get(flightKey);
  if (pending) return pending;

  const promise = (async () => {
    const altUrduId: UrduTafsirSourceId = urduSourceId === '160' ? '159' : '160';

    const [urPrimary, enPrimary] = await Promise.allSettled([
      fetchSingleTafsir(urduSourceId, verseKey),
      fetchSingleTafsir('168', verseKey),
    ]);

    let urduResult = urPrimary.status === 'fulfilled' ? urPrimary.value : null;
    if (!urduResult || !urduResult.text) {
      const urFallback = await fetchSingleTafsir(altUrduId, verseKey).catch(() => null);
      if (urFallback && urFallback.text) urduResult = urFallback;
    }

    let englishResult = enPrimary.status === 'fulfilled' ? enPrimary.value : null;
    if (!englishResult || !englishResult.text) {
      const enFallback = await fetchSingleTafsir('169', verseKey).catch(() => null);
      if (enFallback && enFallback.text) englishResult = enFallback;
    }

    if (!urduResult?.text && !englishResult?.text) {
      throw new Error('اس آیت کی تفسیر اس وقت لوڈ نہیں ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔');
    }

    const coveredVerses = urduResult?.covered || englishResult?.covered || [verseKey];
    const sourceMeta = URDU_TAFSIR_SOURCES.find((s) => s.id === urduSourceId);

    const payload: AyahDarsData = {
      verseKey,
      coveredVerses,
      urduSourceId,
      urduSourceName: sourceMeta?.labelUrdu || urduResult?.sourceName || 'تفسیر ابنِ کثیر',
      urduText: urduResult?.text || '',
      englishSourceName: englishResult?.sourceName || "Ma'arif al-Qur'an",
      englishText: englishResult?.text || '',
    };

    // Populate cache for all verses covered by this passage (e.g., 30:1..30:7)
    for (const vk of coveredVerses) {
      const k = `${urduSourceId}:${vk}`;
      memCache.set(k, payload);
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${k}`, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
    }
    memCache.set(flightKey, payload);
    return payload;
  })().finally(() => {
    inFlight.delete(flightKey);
  });

  inFlight.set(flightKey, promise);
  return promise;
}
