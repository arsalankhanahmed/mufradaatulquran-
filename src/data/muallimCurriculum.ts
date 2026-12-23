import type { MuallimLesson } from '../types/quran';
import { MUALLIM_LESSONS_PART_1 } from './muallimCurriculum/part1';
import { MUALLIM_LESSONS_PART_2 } from './muallimCurriculum/part2';
import { MUALLIM_LESSONS_PART_3 } from './muallimCurriculum/part3';

export interface MuallimSectionMeta {
  id: string;
  order: string;
  titleArabic: string;
  titleUrdu: string;
  shortLabelUrdu: string;
  lessonIds: string[];
}

export const MUALLIM_SECTIONS: MuallimSectionMeta[] = [
  {
    id: 'ism-jumlah',
    order: '01',
    titleArabic: 'اَلْجُمْلَةُ الْاِسْمِيَّةُ وَالنَّوَاسِخُ',
    titleUrdu: 'جملہ اسمیہ اور نواسخ کی مشقیں',
    shortLabelUrdu: 'اسمیہ و نواسخ',
    lessonIds: ['mi-01', 'mi-02', 'mi-03', 'mi-04', 'mi-05'],
  },
  {
    id: 'fil-asalib',
    order: '02',
    titleArabic: 'أَسَالِيبُ الْفِعْلِ وَالْمَفَاعِيلِ وَالْحَالِ',
    titleUrdu: 'فعل کے اسالیب، مفاعیل، حال اور تمییز',
    shortLabelUrdu: 'مفاعیل و حال',
    lessonIds: ['mi-06', 'mi-07', 'mi-08', 'mi-09', 'mi-10'],
  },
  {
    id: 'shart-taajjub',
    order: '03',
    titleArabic: 'أَسَالِيبُ الشَّرْطِ وَالتَّعَجُّبِ وَالْعَدَدِ',
    titleUrdu: 'شرط، تعجب، تفضیل اور عدد کے قواعد',
    shortLabelUrdu: 'شرط و عدد',
    lessonIds: ['mi-11', 'mi-12', 'mi-13', 'mi-14', 'mi-15'],
  },
  {
    id: 'tabirat-tarjamah',
    order: '04',
    titleArabic: 'اَلتَّعْبِيرَاتُ وَالتَّرَاكِيبُ الْمُتَقَدِّمَةُ',
    titleUrdu: 'حروفِ جر، موصول، مصدر مؤول اور تعبیرات',
    shortLabelUrdu: 'ترکیب و تعبیر',
    lessonIds: ['mi-16', 'mi-17', 'mi-18', 'mi-19', 'mi-20'],
  },
  {
    id: 'insha-amali',
    order: '05',
    titleArabic: 'اَلْإِنْشَاءُ الْعَمَلِيُّ (الرَّسَائِلُ وَالْحِوَارُ وَالْمَقَالُ)',
    titleUrdu: 'عملی انشاء: خط، مکالمہ، مضمون اور تلخیص',
    shortLabelUrdu: 'خط و مضمون',
    lessonIds: ['mi-21', 'mi-22', 'mi-23', 'mi-24'],
  },
];

export const MUALLIM_LESSONS: MuallimLesson[] = [
  ...MUALLIM_LESSONS_PART_1,
  ...MUALLIM_LESSONS_PART_2,
  ...MUALLIM_LESSONS_PART_3,
];
