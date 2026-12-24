import type { NafhatLesson } from '../types/quran';
import { NAFHAT_ARAB_LESSONS_PART_1 } from './nafhatArabCurriculum/part1';
import { NAFHAT_ARAB_LESSONS_PART_2 } from './nafhatArabCurriculum/part2';
import { NAFHAT_ARAB_LESSONS_PART_3 } from './nafhatArabCurriculum/part3';
import { NAFHAT_ARAB_LESSONS_PART_4 } from './nafhatArabCurriculum/part4';
import { NAFHAT_ARAB_LESSONS_PART_5 } from './nafhatArabCurriculum/part5';
import { NAFHAT_ARAB_LESSONS_PART_6 } from './nafhatArabCurriculum/part6';
import { NAFHAT_ARAB_LESSONS_PART_7 } from './nafhatArabCurriculum/part7';
import { NAFHAT_ARAB_LESSONS_PART_8 } from './nafhatArabCurriculum/part8';
import { NAFHAT_ARAB_LESSONS_PART_9 } from './nafhatArabCurriculum/part9';

export interface NafhatSectionMeta {
  id: string;
  order: string;
  titleArabic: string;
  titleUrdu: string;
  shortLabelUrdu: string;
  lessonIds: string[];
}

export const NAFHAT_ARAB_SECTIONS: NafhatSectionMeta[] = [
  {
    id: 'intro-ethics',
    order: '01',
    titleArabic: 'المُقَدِّمَةُ وَالْحِكَايَاتُ الْأَخْلَاقِيَّةُ',
    titleUrdu: 'مقدمہ اور حکایاتِ اخلاقیہ',
    shortLabelUrdu: 'اخلاق و قصص',
    lessonIds: ['n-01', 'n-02', 'n-03', 'n-04', 'n-05', 'n-25', 'n-26', 'n-27', 'n-28', 'n-51', 'n-52', 'n-54', 'n-61', 'n-67', 'n-74', 'n-77'],
  },
  {
    id: 'history-sahabah',
    order: '02',
    titleArabic: 'وَقَائِعُ الصَّحَابَةِ وَالتَّارِيخِ الْإِسْلَامِيِّ',
    titleUrdu: 'واقعاتِ صحابہؓ اور تاریخِ اسلام',
    shortLabelUrdu: 'تاریخ و صحابہؓ',
    lessonIds: ['n-06', 'n-07', 'n-08', 'n-09', 'n-10', 'n-29', 'n-30', 'n-31', 'n-32', 'n-53', 'n-55', 'n-65', 'n-69', 'n-71', 'n-75'],
  },
  {
    id: 'wit-wisdom',
    order: '03',
    titleArabic: 'الذَّكَاءُ وَالْفَصَاحَةُ وَالطَّرَائِفُ الْأَدَبِيَّةُ',
    titleUrdu: 'ذہانت، فصاحت اور لطائفِ ادب',
    shortLabelUrdu: 'ذہانت و لطائف',
    lessonIds: ['n-11', 'n-12', 'n-13', 'n-14', 'n-15', 'n-33', 'n-34', 'n-35', 'n-36', 'n-37', 'n-38', 'n-49', 'n-56', 'n-57', 'n-63', 'n-66', 'n-68', 'n-73'],
  },
  {
    id: 'proverbs',
    order: '04',
    titleArabic: 'أَمْثَالُ الْعَرَبِ وَالْخُطَبُ وَالرَّسَائِلُ',
    titleUrdu: 'امثالِ عرب، مکتوبات اور خطبات',
    shortLabelUrdu: 'امثال و خطبات',
    lessonIds: ['n-16', 'n-17', 'n-18', 'n-19', 'n-39', 'n-40', 'n-41', 'n-42', 'n-43', 'n-44', 'n-50', 'n-58', 'n-62', 'n-70', 'n-72', 'n-76'],
  },
  {
    id: 'poetry',
    order: '05',
    titleArabic: 'اَلْبَابُ الثَّانِي: اَلْمُخْتَارَاتُ الشِّعْرِيَّةُ',
    titleUrdu: 'الباب الثانی: منتخب عربی اشعار',
    shortLabelUrdu: 'منتخب اشعار',
    lessonIds: ['n-20', 'n-21', 'n-22', 'n-23', 'n-24', 'n-45', 'n-46', 'n-47', 'n-48', 'n-59', 'n-60', 'n-64', 'n-78', 'n-79'],
  },
];

export const NAFHAT_ARAB_LESSONS: NafhatLesson[] = [
  ...NAFHAT_ARAB_LESSONS_PART_1,
  ...NAFHAT_ARAB_LESSONS_PART_2,
  ...NAFHAT_ARAB_LESSONS_PART_3,
  ...NAFHAT_ARAB_LESSONS_PART_4,
  ...NAFHAT_ARAB_LESSONS_PART_5,
  ...NAFHAT_ARAB_LESSONS_PART_6,
  ...NAFHAT_ARAB_LESSONS_PART_7,
  ...NAFHAT_ARAB_LESSONS_PART_8,
  ...NAFHAT_ARAB_LESSONS_PART_9,
];
