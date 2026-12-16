import type { QudooriLesson } from '../types/quran';
import { BUYU_FULL_PARAGRAPH_LESSONS } from './qudooriBuyuFullLessons/part1_buyu';
import { BUYU_KHIYARAT_LESSONS } from './qudooriBuyuFullLessons/part2_khiyarat';
import { BUYU_FASID_MURABAHAH_LESSONS } from './qudooriBuyuFullLessons/part3_fasid_murabahah';
import { BUYU_RIBA_SALAM_SARF_LESSONS } from './qudooriBuyuFullLessons/part4_riba_salam_sarf';
import { ETHICS_INHERITANCE_LESSONS } from './qudooriSeeds/ethicsInheritanceLessons';
import { FAMILY_LESSONS } from './qudooriSeeds/familyLessons';
import { PENAL_JUDICIARY_LESSONS } from './qudooriSeeds/penalJudiciaryLessons';
import { TRANSACTIONS_LESSONS } from './qudooriSeeds/transactionsLessons';

/**
 * Complete preloaded Mukhtasar al-Qudoori library.
 * Kitab-ul-Buyu (01) and all 9 of its Abwab include 100% preloaded 5-part lessons for all 76 consecutive paragraphs.
 * Books 02–51 and remaining Abwab include full unabridged Arabic text plus preloaded opening lessons.
 * Ibadat chapters (Taharah, Salah, Zakah, Sawm, Hajj) are strictly excluded.
 */
export const SEEDED_QUDOORI_LESSONS: Record<string, QudooriLesson[]> = {
  buyu: BUYU_FULL_PARAGRAPH_LESSONS,
  ...BUYU_KHIYARAT_LESSONS,
  ...BUYU_FASID_MURABAHAH_LESSONS,
  ...BUYU_RIBA_SALAM_SARF_LESSONS,
  ...TRANSACTIONS_LESSONS,
  ...FAMILY_LESSONS,
  ...PENAL_JUDICIARY_LESSONS,
  ...ETHICS_INHERITANCE_LESSONS,
};
