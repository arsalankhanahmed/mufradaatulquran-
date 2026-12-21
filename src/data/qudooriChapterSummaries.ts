import type { QudooriChapterSummary } from '../types/quran';
import { CHAPTER_SUMMARIES_PART1 } from './qudooriChapterSummaries/part1';
import { CHAPTER_SUMMARIES_PART2 } from './qudooriChapterSummaries/part2';

/**
 * Complete Chapter-Level Summaries (خلاصہِ باب / کتاب) for ALL 73 scopes
 * in Mukhtasar al-Qudoori (01 Kitab-ul-Buyu through 51 Kitab-ul-Faraid, excluding Ibadat).
 */
export const QUDOORI_CHAPTER_SUMMARIES: Record<string, QudooriChapterSummary> = {
  ...CHAPTER_SUMMARIES_PART1,
  ...CHAPTER_SUMMARIES_PART2,
};

export function getChapterSummaryForScope(scopeKey: string): QudooriChapterSummary | null {
  return QUDOORI_CHAPTER_SUMMARIES[scopeKey] || null;
}
