import fullMatnRaw from '../data/qudooriFullMatn.json';
import { SEEDED_QUDOORI_LESSONS } from '../data/qudooriSeedLesson';
import type { QudooriBab, QudooriKitab, QudooriLesson, QudooriMatnParagraph } from '../types/quran';

const STORAGE_KEY = 'mufradaat_qudoori_lessons_v4';
const V3_STORAGE_KEY = 'mufradaat_qudoori_lessons_v3';
const V2_STORAGE_KEY = 'mufradaat_qudoori_lessons_v2';
const LEGACY_STORAGE_KEY = 'mufradaat_qudoori_lessons_v1';

const FULL_MATN_MAP = fullMatnRaw as Record<string, QudooriMatnParagraph[]>;

const KITAB_CHUNK_LOADERS = import.meta.glob('../data/qudooriLessons/*.json') as Record<
  string,
  () => Promise<{ default: Record<string, QudooriLesson[]> }>
>;

const loadedKitabCache = new Map<string, Record<string, QudooriLesson[]>>();

export function hasPreloadedKitabChunk(kitabId: string): boolean {
  return `../data/qudooriLessons/${kitabId}.json` in KITAB_CHUNK_LOADERS;
}

export async function loadKitabLessons(
  kitabId: string,
): Promise<Record<string, QudooriLesson[]>> {
  const cached = loadedKitabCache.get(kitabId);
  if (cached) return cached;

  const loader = KITAB_CHUNK_LOADERS[`../data/qudooriLessons/${kitabId}.json`];
  if (!loader) return {};

  const mod = await loader();
  const data = (mod?.default || {}) as Record<string, QudooriLesson[]>;
  loadedKitabCache.set(kitabId, data);
  return data;
}

export function getQudooriScopeKey(kitabId: string, babId: string | null): string {
  return babId ? `${kitabId}::${babId}` : kitabId;
}

export function getFullMatnForScope(scopeKey: string): QudooriMatnParagraph[] {
  return FULL_MATN_MAP[scopeKey] || [];
}

export function getFullMatnCount(kitabId: string, babId: string | null): number {
  return getFullMatnForScope(getQudooriScopeKey(kitabId, babId)).length;
}

export function normalizeArabicForMatch(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0600-\u06FF\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findLessonForParagraph(
  lessons: QudooriLesson[],
  paragraph: QudooriMatnParagraph,
  paragraphIndex: number,
): QudooriLesson | null {
  const byIndex = lessons.find((l) => l.paragraphIndex === paragraphIndex);
  if (byIndex) return byIndex;

  // Fallback: match preloaded seed lessons whose opening phrase matches this exact paragraph
  const targetNorm = normalizeArabicForMatch(paragraph.text);
  const head = targetNorm.split(' ').slice(0, 6).join(' ');
  if (head.length < 10) return null;

  for (const lesson of lessons) {
    if (lesson.paragraphIndex !== undefined) continue;
    const lessonNorm = normalizeArabicForMatch(lesson.arabicText);
    if (
      lessonNorm.includes(head) ||
      (targetNorm.length >= 20 && lessonNorm.startsWith(targetNorm.slice(0, 28)))
    ) {
      return lesson;
    }
  }
  return null;
}

function isCustomLesson(lesson: QudooriLesson): boolean {
  return typeof lesson?.id === 'string' && !lesson.id.startsWith('seed-');
}

export function mergeScopeLessonsWithSeed(
  existingLessons: QudooriLesson[],
  chunkLessons: QudooriLesson[],
): QudooriLesson[] {
  const custom = existingLessons.filter(isCustomLesson);
  const byIdx = new Map<number, QudooriLesson>();
  for (const item of chunkLessons) {
    if (item.paragraphIndex !== undefined) {
      byIdx.set(item.paragraphIndex, item);
    }
  }
  // Custom user-regenerated lessons override seeded ones for the same paragraphIndex
  for (const item of custom) {
    if (item.paragraphIndex !== undefined) {
      byIdx.set(item.paragraphIndex, item);
    }
  }
  const orderedSeeded = Array.from(byIdx.values()).sort(
    (a, b) => (a.paragraphIndex ?? 0) - (b.paragraphIndex ?? 0),
  );
  const unindexedCustom = custom.filter((c) => c.paragraphIndex === undefined);
  return [...unindexedCustom, ...orderedSeeded];
}

function mergeWithSeededLessons(
  sources: Array<Record<string, QudooriLesson[]> | null>,
): Record<string, QudooriLesson[]> {
  const merged: Record<string, QudooriLesson[]> = {};
  const seenCustomIds = new Set<string>();

  for (const [scopeKey, seededList] of Object.entries(SEEDED_QUDOORI_LESSONS)) {
    merged[scopeKey] = [...seededList];
  }

  for (const source of sources) {
    if (!source || typeof source !== 'object') continue;
    for (const [scopeKey, lessons] of Object.entries(source)) {
      if (!Array.isArray(lessons)) continue;
      const customLessons = lessons.filter((lesson) => {
        if (!isCustomLesson(lesson) || seenCustomIds.has(lesson.id)) return false;
        seenCustomIds.add(lesson.id);
        return true;
      });
      if (customLessons.length > 0) {
        const existing = merged[scopeKey] || [];
        merged[scopeKey] = [...customLessons, ...existing];
      }
    }
  }

  return merged;
}

function readJsonMap(key: string): Record<string, QudooriLesson[]> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, QudooriLesson[]>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function loadQudooriLessons(): Record<string, QudooriLesson[]> {
  const v4Map = readJsonMap(STORAGE_KEY);
  const v3Map = readJsonMap(V3_STORAGE_KEY);
  const v2Map = readJsonMap(V2_STORAGE_KEY);
  const v1Map = readJsonMap(LEGACY_STORAGE_KEY);
  const merged = mergeWithSeededLessons([v4Map, v3Map, v2Map, v1Map]);
  saveQudooriLessons(merged);
  return merged;
}

export function saveQudooriLessons(map: Record<string, QudooriLesson[]>): void {
  try {
    // Only persist custom lessons & Buyu-sized maps safely without blowing 5MB localStorage quota
    const customOnly: Record<string, QudooriLesson[]> = {};
    for (const [scopeKey, lessons] of Object.entries(map)) {
      const custom = lessons.filter(isCustomLesson);
      if (custom.length > 0) {
        customOnly[scopeKey] = custom;
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
  } catch {
    // Ignore storage quota errors
  }
}

export async function generateQudooriLesson(params: {
  kitab: QudooriKitab;
  bab: QudooriBab | null;
  arabicText?: string;
  paragraphIndex?: number;
}): Promise<QudooriLesson> {
  const { kitab, bab, arabicText, paragraphIndex } = params;
  const res = await fetch('/api/qudoori-lesson', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kitabId: kitab.id,
      babId: bab?.id ?? null,
      paragraphIndex,
      titleArabic: bab ? `${kitab.titleArabic} — ${bab.titleArabic}` : kitab.titleArabic,
      titleUrdu: bab ? `${kitab.titleUrdu} — ${bab.titleUrdu}` : kitab.titleUrdu,
      arabicText: arabicText?.trim() || '',
    }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      errBody.error || 'سبق تیار نہیں ہو سکا۔ براہِ کرم دوبارہ کوشش کریں۔',
    );
  }

  return (await res.json()) as QudooriLesson;
}
