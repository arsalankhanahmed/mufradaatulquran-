import type { TahawiyyahLesson } from '../types/quran';
import { TAHAWIYYAH_PART1 } from './tahawiyyahCurriculum/part1';
import { TAHAWIYYAH_PART2 } from './tahawiyyahCurriculum/part2';
import { TAHAWIYYAH_PART3 } from './tahawiyyahCurriculum/part3';

export interface TahawiyyahSectionMeta {
  id: string;
  titleArabic: string;
  titleUrdu: string;
  shortLabelUrdu: string;
  lessonIds: string[];
}

export const TAHAWIYYAH_SECTIONS: TahawiyyahSectionMeta[] = [
  {
    id: 'tawheed-sifat',
    titleArabic: 'التَّوْحِيدُ وَصِفَاتُ اللّٰهِ تَعَالَى',
    titleUrdu: 'توحید، صفاتِ الٰہیہ اور تقدیر و عدل',
    shortLabelUrdu: 'توحید و صفات (1–33)',
    lessonIds: ['a-01', 'a-02', 'a-03'],
  },
  {
    id: 'risalah-quran-miraj',
    titleArabic: 'الرِّسَالَةُ، الْقُرْآنُ، الْمِعْرَاجُ وَالرُّؤْيَةُ',
    titleUrdu: 'رسالت، قرآن، معراج اور رؤیتِ باری',
    shortLabelUrdu: 'رسالت و قرآن (34–55)',
    lessonIds: ['a-04', 'a-05', 'a-06'],
  },
  {
    id: 'qadr-iman-akhirah',
    titleArabic: 'الْقَدَرُ وَالْإِيمَانُ وَالْآخِرَةُ',
    titleUrdu: 'میثاق، ایمان اور عقائدِ آخرت',
    shortLabelUrdu: 'ایمان و آخرت (56–82)',
    lessonIds: ['a-07', 'a-08', 'a-09'],
  },
  {
    id: 'jamaah-sahabah-imamate',
    titleArabic: 'الْجَمَاعَةُ وَالصَّحَابَةُ وَالْإِمَامَةُ وَالْخَاتِمَةُ',
    titleUrdu: 'جماعت، صحابہؓ، امامت اور خاتمہ',
    shortLabelUrdu: 'جماعت و صحابہؓ (83–105)',
    lessonIds: ['a-10', 'a-11', 'a-12'],
  },
];

export const TAHAWIYYAH_LESSONS: TahawiyyahLesson[] = [
  ...TAHAWIYYAH_PART1,
  ...TAHAWIYYAH_PART2,
  ...TAHAWIYYAH_PART3,
];
