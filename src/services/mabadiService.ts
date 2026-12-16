import { SEEDED_MABADI_ANALYSES } from '../data/mabadiChapters';
import type { MabadiAnalysis, MabadiChapter } from '../types/quran';

const STORAGE_KEY = 'mufradaat_mabadi_analyses_v1';

export function loadMabadiAnalyses(): Record<string, MabadiAnalysis[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEEDED_MABADI_ANALYSES));
      return SEEDED_MABADI_ANALYSES;
    }
    const parsed = JSON.parse(raw) as Record<string, MabadiAnalysis[]>;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
    return SEEDED_MABADI_ANALYSES;
  } catch {
    return SEEDED_MABADI_ANALYSES;
  }
}

export function saveMabadiAnalyses(map: Record<string, MabadiAnalysis[]>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export async function analyzeMabadiPassage(
  chapter: MabadiChapter,
  arabicText: string,
): Promise<MabadiAnalysis> {
  const res = await fetch('/api/mabadi-analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chapterId: chapter.id,
      chapterTitleArabic: chapter.titleArabic,
      chapterTitleUrdu: chapter.titleUrdu,
      arabicText: arabicText.trim(),
    }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'عبارت کی تحقیق حاصل نہیں ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔');
  }

  return (await res.json()) as MabadiAnalysis;
}
