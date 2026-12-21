import type { ShashiSessionLesson } from '../types/quran';
import { USUL_SHASHI_PART1 } from './usulShashiCurriculum/part1';
import { USUL_SHASHI_PART2 } from './usulShashiCurriculum/part2';
import { USUL_SHASHI_PART3 } from './usulShashiCurriculum/part3';
import { USUL_SHASHI_PART4 } from './usulShashiCurriculum/part4';
import { USUL_SHASHI_PART5 } from './usulShashiCurriculum/part5';

export interface UsulShashiSection {
  id: string;
  shortLabelUrdu: string;
  titleArabic: string;
  titleUrdu: string;
  lessonIds: string[];
}

export const USUL_SHASHI_SECTIONS: UsulShashiSection[] = [
  {
    id: 'kitab-wad-istemal',
    shortLabelUrdu: 'وضع و استعمال',
    titleArabic: 'كِتَابُ اللَّهِ — الْوَضْعُ وَالِاسْتِعْمَالُ',
    titleUrdu: 'کتاب اللہ: خاص، عام، مطلق و مقید، تخصیص، اداء و قضاء، مشترک، مؤول، حقیقت، مجاز، صریح، کنایہ',
    lessonIds: [
      's-01',
      's-02',
      's-03',
      's-04',
      's-05',
      's-06',
      's-07',
      's-08',
      's-09',
      's-10',
      's-11',
      's-12',
      's-33',
      's-34',
      's-35',
    ],
  },
  {
    id: 'wuduh-dalalah-bayan',
    shortLabelUrdu: 'وضوح، حروف و بیان',
    titleArabic: 'الْوُضُوحُ وَالْخَفَاءُ، الدَّلَالَاتُ، الْحُرُوفُ وَالْبَيَانُ',
    titleUrdu: 'وضوح و خفاء، وجوہِ دلالت، استثناء، حروفِ عطف و غایت و شرط، بیان کی اقسام اور نسخ',
    lessonIds: [
      's-13',
      's-14',
      's-15',
      's-16',
      's-17',
      's-18',
      's-19',
      's-20',
      's-21',
      's-22',
      's-23',
      's-36',
      's-37',
      's-38',
      's-39',
      's-40',
    ],
  },
  {
    id: 'sunnah-ijma-qiyas',
    shortLabelUrdu: 'سنت، اجماع و قیاس',
    titleArabic: 'السُّنَّةُ، الْإِجْمَاعُ، الْقِيَاسُ، الْقَوَادِحُ وَالِاجْتِهَادُ',
    titleUrdu: 'سنت، انقطاع و طعنِ راوی، اجماع، سبب و علت، مسالکِ علت، قوادحِ قیاس، استصحاب، اجتہاد اور اہلیت',
    lessonIds: [
      's-24',
      's-25',
      's-26',
      's-27',
      's-28',
      's-29',
      's-30',
      's-31',
      's-32',
      's-41',
      's-42',
      's-43',
      's-44',
      's-45',
      's-46',
    ],
  },
];

export const USUL_SHASHI_LESSONS: ShashiSessionLesson[] = [
  ...USUL_SHASHI_PART1,
  ...USUL_SHASHI_PART2,
  ...USUL_SHASHI_PART3,
  ...USUL_SHASHI_PART4,
  ...USUL_SHASHI_PART5,
];
