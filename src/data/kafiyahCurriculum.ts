import type { KafiyahLesson } from '../types/quran';
import { KAFIYAH_PART1 } from './kafiyahCurriculum/part1';
import { KAFIYAH_PART2 } from './kafiyahCurriculum/part2';
import { KAFIYAH_PART3 } from './kafiyahCurriculum/part3';
import { KAFIYAH_PART4 } from './kafiyahCurriculum/part4';

export interface KafiyahSectionMeta {
  id: string;
  titleArabic: string;
  titleUrdu: string;
  shortLabelUrdu: string;
  lessonIds: string[];
}

export const KAFIYAH_SECTIONS: KafiyahSectionMeta[] = [
  {
    id: 'kalimah-murab-marfuat',
    titleArabic: 'الْكَلِمَةُ، الْمُعْرَبُ وَالْمَبْنِيُّ وَالْمَرْفُوعَاتُ',
    titleUrdu: 'کلمہ، معرب و مبنی اور مرفوعات',
    shortLabelUrdu: 'مرفوعات (01–12)',
    lessonIds: ['k-01', 'k-02', 'k-03', 'k-04', 'k-05', 'k-06', 'k-07', 'k-08', 'k-09', 'k-10', 'k-11', 'k-12'],
  },
  {
    id: 'mansubat-majrurat',
    titleArabic: 'الْمَنْصُوبَاتُ وَالْمَجْرُورَاتُ',
    titleUrdu: 'منصوبات اور مجرورات',
    shortLabelUrdu: 'منصوبات و مجرورات (13–24)',
    lessonIds: ['k-13', 'k-14', 'k-15', 'k-16', 'k-17', 'k-18', 'k-19', 'k-20', 'k-21', 'k-22', 'k-23', 'k-24'],
  },
  {
    id: 'tawabi-mabniyat-marif',
    titleArabic: 'التَّوَابِعُ، الْمُضْمَرَاتُ، الْمَبْنِيَّاتُ وَالْمَعَارِفُ',
    titleUrdu: 'توابع، مضمرات، مبنيات اور معارف',
    shortLabelUrdu: 'توابع و مبنيات (25–32)',
    lessonIds: ['k-25', 'k-26', 'k-27', 'k-28', 'k-29', 'k-30', 'k-31', 'k-32'],
  },
  {
    id: 'mushtaqqat-afaal-huruf',
    titleArabic: 'الْمُشْتَقَّاتُ، الْأَفْعَالُ وَالْحُرُوفُ',
    titleUrdu: 'مشتقات، افعال اور حروف',
    shortLabelUrdu: 'مشتقات، افعال و حروف (33–40)',
    lessonIds: ['k-33', 'k-34', 'k-35', 'k-36', 'k-37', 'k-38', 'k-39', 'k-40'],
  },
];

export const KAFIYAH_LESSONS: KafiyahLesson[] = [
  ...KAFIYAH_PART1,
  ...KAFIYAH_PART2,
  ...KAFIYAH_PART3,
  ...KAFIYAH_PART4,
];
