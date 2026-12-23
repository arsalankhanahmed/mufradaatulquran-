import type { SharahTahzeebLesson } from '../types/quran';
import { SHARAH_TAHZEEB_PART1 } from './sharahTahzeebCurriculum/part1';
import { SHARAH_TAHZEEB_PART2 } from './sharahTahzeebCurriculum/part2';
import { SHARAH_TAHZEEB_PART3 } from './sharahTahzeebCurriculum/part3';
import { SHARAH_TAHZEEB_PART4 } from './sharahTahzeebCurriculum/part4';

export interface SharahTahzeebSectionMeta {
  id: string;
  titleArabic: string;
  titleUrdu: string;
  shortLabelUrdu: string;
  lessonIds: string[];
}

export const SHARAH_TAHZEEB_SECTIONS: SharahTahzeebSectionMeta[] = [
  {
    id: 'muqaddimah-tasawwurat',
    titleArabic: 'الْمُقَدِّمَةُ وَمَبَادِئُ التَّصَوُّرَاتِ',
    titleUrdu: 'مقدمہ اور تصورات کی بنیادی باتیں',
    shortLabelUrdu: 'تصورات (01–07)',
    lessonIds: ['t-01', 't-02', 't-03', 't-04', 't-05', 't-06', 't-07'],
  },
  {
    id: 'muarrif-qazaya',
    titleArabic: 'الْمُعَرِّفُ وَالْقَضَايَا وَالْمُوَجَّهَاتُ',
    titleUrdu: 'مُعَرِّف، قضایا اور موجّہات (بسیطہ و مرکبہ)',
    shortLabelUrdu: 'معرّف و موجّہات (08–13)',
    lessonIds: ['t-08', 't-09', 't-10', 't-11', 't-12', 't-13'],
  },
  {
    id: 'tanaquz-aks',
    titleArabic: 'التَّنَاقُضُ وَالْعَكْسُ',
    titleUrdu: 'تناقض اور عکس کے احکام',
    shortLabelUrdu: 'تناقض و عکس (14–17)',
    lessonIds: ['t-14', 't-15', 't-16', 't-17'],
  },
  {
    id: 'qiyas-burhan',
    titleArabic: 'الْقِيَاسُ وَالْأَشْكَالُ الْأَرْبَعَةُ وَالْبُرْهَانُ',
    titleUrdu: 'قیاس، اشکالِ اربعہ اور برہان',
    shortLabelUrdu: 'قیاس و برہان (18–24)',
    lessonIds: ['t-18', 't-19', 't-20', 't-21', 't-22', 't-23', 't-24'],
  },
  {
    id: 'lawahiq-sinaat',
    titleArabic: 'لَوَاحِقُ الْقِيَاسِ وَالصِّنَاعَاتُ الْخَمْسُ',
    titleUrdu: 'مبادیاتِ علوم، لواحقِ قیاس اور صناعاتِ خمسہ',
    shortLabelUrdu: 'لواحق و صناعات (25–30)',
    lessonIds: ['t-25', 't-26', 't-27', 't-28', 't-29', 't-30'],
  },
];

export const SHARAH_TAHZEEB_LESSONS: SharahTahzeebLesson[] = [
  ...SHARAH_TAHZEEB_PART1,
  ...SHARAH_TAHZEEB_PART2,
  ...SHARAH_TAHZEEB_PART3,
  ...SHARAH_TAHZEEB_PART4,
];
