import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Table2,
  X,
  XCircle,
} from 'lucide-react';
import { ReadAloudButton } from './ReadAloudControls';
import type { ReadAloudLang } from '../hooks/useReadAloud';

type IrabCategory = 'marfu' | 'mansub' | 'majrur' | 'verb-particle';

interface MasterToken {
  id: string;
  arabic: string;
  trailingPunct?: string;
  tarkeebNameUrdu: string;
  category: IrabCategory;
  categoryLabelUrdu: string;
  clueQuestionUrdu: string;
  explanationUrdu: string;
  relatedLessonId: string;
  relatedLessonLabelUrdu: string;
  quizOptionsUrdu: [string, string, string];
  correctOptionIndex: number;
}

const FULL_MASTER_SENTENCE =
  'يَا طَالِبَ الْعِلْمِ، إِنَّ أُسْتَاذَنَا الْحَكِيمَ عَلَّمَ الطُّلَّابَ كُلَّهُمْ إِلَّا خَالِدًا تَعْلِيمًا حَسَنًا يَوْمَ الْجُمُعَةِ أَمَامَ الْمَدْرَسَةِ رَغْبَةً فِي الْخَيْرِ وَهُوَ مُبْتَسِمٌ؛ فَجَاءُوا وَالْفَجْرَ وَصَارُوا أَكْثَرَ تَجْرِبَةً، إِنْ تَجْتَهِدْ تَنْجَحْ!';

const CATEGORY_STYLES: Record<
  IrabCategory,
  { chip: string; chipActive: string; badge: string; labelUrdu: string; shortHintUrdu: string }
> = {
  marfu: {
    chip: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/20',
    chipActive: 'border-emerald-600 bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400/50',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    labelUrdu: 'مرفوع (پیش / رفع)',
    shortHintUrdu: 'فاعل، مبتدا، خبر',
  },
  mansub: {
    chip: 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20',
    chipActive: 'border-amber-600 bg-amber-600 text-white shadow-sm ring-2 ring-amber-400/50',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35',
    labelUrdu: 'منصوب (زبر / نصب)',
    shortHintUrdu: 'مفاعیل، حال، تمییز، اسمِ إِنَّ',
  },
  majrur: {
    chip: 'border-sky-500/35 bg-sky-500/10 text-sky-900 dark:text-sky-200 hover:bg-sky-500/20',
    chipActive: 'border-sky-600 bg-sky-600 text-white shadow-sm ring-2 ring-sky-400/50',
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
    labelUrdu: 'مجرور (زیر / جر)',
    shortHintUrdu: 'مضاف الیہ، جار مجرور',
  },
  'verb-particle': {
    chip: 'border-violet-500/30 bg-violet-500/10 text-violet-900 dark:text-violet-200 hover:bg-violet-500/20',
    chipActive: 'border-violet-600 bg-violet-600 text-white shadow-sm ring-2 ring-violet-400/50',
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    labelUrdu: 'فعل / حرف / جزم',
    shortHintUrdu: 'ماضی، شرط، نواسخ',
  },
};

const MASTER_TOKENS: MasterToken[] = [
  {
    id: 'tk-01',
    arabic: 'يَا طَالِبَ',
    tarkeebNameUrdu: 'منادیٰ مضاف',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر)',
    clueQuestionUrdu: 'کسے پکارا جا رہا ہے؟',
    explanationUrdu:
      'جب کسی کو اضافت والے نام سے پکارا جائے (’’اے علم کے طالب‘‘) تو پہلا لفظ منصوب یعنی زبر والا ہوتا ہے۔',
    relatedLessonId: 'mi-09',
    relatedLessonLabelUrdu: 'سبق 09: استثناء و منادیٰ',
    quizOptionsUrdu: ['منادیٰ مضاف (منصوب)', 'مبتدا مرفوع', 'مضاف الیہ مجرور'],
    correctOptionIndex: 0,
  },
  {
    id: 'tk-02',
    arabic: 'الْعِلْمِ',
    trailingPunct: '،',
    tarkeebNameUrdu: 'مضاف الیہ',
    category: 'majrur',
    categoryLabelUrdu: 'مجرور (زیر)',
    clueQuestionUrdu: 'کس کا / کس کے؟',
    explanationUrdu:
      'مضاف الیہ ہمیشہ مجرور (زیر والا) ہوتا ہے: ’’علم کا طالب‘‘۔ عربی میں اضافت پکڑنے کا یہی سب سے آسان نشان ہے۔',
    relatedLessonId: 'mi-01',
    relatedLessonLabelUrdu: 'سبق 01: مبتدا و خبر',
    quizOptionsUrdu: ['مفعول بہ', 'مضاف الیہ (مجرور)', 'حال'],
    correctOptionIndex: 1,
  },
  {
    id: 'tk-03',
    arabic: 'إِنَّ أُسْتَاذَنَا',
    tarkeebNameUrdu: 'حرف مشبہ بالفعل + اسمِ إِنَّ',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر)',
    clueQuestionUrdu: 'إِنَّ کا عمل کیا ہے؟',
    explanationUrdu:
      'إِنَّ اپنے اسم کو زبر (نصب) دیتا ہے — اس لیے أُسْتَاذَ منصوب ہے اور نَا کی ضمیر اس کا مضاف الیہ ہے۔',
    relatedLessonId: 'mi-04',
    relatedLessonLabelUrdu: 'سبق 04: إِنَّ اور اخواتہا',
    quizOptionsUrdu: ['مبتدا مؤخر', 'فاعل مرفوع', 'اسمِ إِنَّ (منصوب)'],
    correctOptionIndex: 2,
  },
  {
    id: 'tk-04',
    arabic: 'الْحَكِيمَ',
    tarkeebNameUrdu: 'صفت (نعت)',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (تبعیت)',
    clueQuestionUrdu: 'کیسے استاد؟',
    explanationUrdu:
      'صفت اپنے پیچھے والے لفظ (موصوف: أُسْتَاذَ) کی ہر بات میں نقل کرتی ہے — چونکہ وہ منصوب تھا اس لیے الْحَكِيمَ بھی منصوب ہے!',
    relatedLessonId: 'mi-01',
    relatedLessonLabelUrdu: 'سبق 01: مبتدا و خبر',
    quizOptionsUrdu: ['صفت / نعت (منصوب)', 'تمییز', 'مفعول فیہ'],
    correctOptionIndex: 0,
  },
  {
    id: 'tk-05',
    arabic: 'عَلَّمَ',
    tarkeebNameUrdu: 'خبرِ إِنَّ (جملہ فعلیہ)',
    category: 'verb-particle',
    categoryLabelUrdu: 'فعل ماضی (خبر محلاً مرفوع)',
    clueQuestionUrdu: 'استاد کے بارے میں کیا بات بتائی گئی؟',
    explanationUrdu:
      'پورا فعلیہ جملہ مل کر إِنَّ کی خبر ہے (محلاً مرفوع)۔ عَلَّمَ کا فاعل ضمیر ہُوَ اندر چھپی ہوئی ہے جو استاد کی طرف لوٹتی ہے۔',
    relatedLessonId: 'mi-04',
    relatedLessonLabelUrdu: 'سبق 04: إِنَّ اور اخواتہا',
    quizOptionsUrdu: ['مضاف الیہ', 'فعل ماضی / خبرِ إِنَّ', 'منادیٰ'],
    correctOptionIndex: 1,
  },
  {
    id: 'tk-06',
    arabic: 'الطُّلَّابَ',
    tarkeebNameUrdu: 'مفعول بہ',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر)',
    clueQuestionUrdu: 'کس کو سکھایا / کس پر کام ہوا؟',
    explanationUrdu:
      'جس شخص یا چیز پر کام واقع ہو وہ مفعول بہ ہوتا ہے اور ہمیشہ منصوب (زبر والا) رہتا ہے۔',
    relatedLessonId: 'mi-06',
    relatedLessonLabelUrdu: 'سبق 06: مفعول مطلق و مفاعیل',
    quizOptionsUrdu: ['فاعل مرفوع', 'مضاف الیہ', 'مفعول بہ (منصوب)'],
    correctOptionIndex: 2,
  },
  {
    id: 'tk-07',
    arabic: 'كُلَّهُمْ',
    tarkeebNameUrdu: 'تاکیدِ معنوی',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (تبعیت)',
    clueQuestionUrdu: '’’سب کے سب‘‘ پر زور',
    explanationUrdu:
      'كُلّ جب ضمیر کے ساتھ کسی اسم کے بعد آئے تو وہ تاکید ہوتا ہے اور پیچھے والے لفظ (الطُّلَّابَ) جیسا ہی اعراب لیتا ہے۔',
    relatedLessonId: 'mi-01',
    relatedLessonLabelUrdu: 'سبق 01: مبتدا و خبر',
    quizOptionsUrdu: ['تاکیدِ معنوی (منصوب)', 'تمییز', 'مفعول معہ'],
    correctOptionIndex: 0,
  },
  {
    id: 'tk-08',
    arabic: 'إِلَّا خَالِدًا',
    tarkeebNameUrdu: 'مستثنیٰ',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر)',
    clueQuestionUrdu: 'کس کو الگ کیا گیا؟ (سوائے)',
    explanationUrdu:
      'جب جملہ مثبت ہو اور پہلے پورا گروہ (الطُّلَّابَ) موجود ہو تو إِلَّا کے بعد آنے والا اسم لازماً منصوب ہوتا ہے۔',
    relatedLessonId: 'mi-09',
    relatedLessonLabelUrdu: 'سبق 09: استثناء و منادیٰ',
    quizOptionsUrdu: ['مفعول لأجلہ', 'مستثنیٰ (منصوب)', 'مبتدا'],
    correctOptionIndex: 1,
  },
  {
    id: 'tk-09',
    arabic: 'تَعْلِيمًا حَسَنًا',
    tarkeebNameUrdu: 'مفعول مطلق + صفت',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر)',
    clueQuestionUrdu: 'کیسے / کتنی اچھی تعلیم دی؟',
    explanationUrdu:
      'جملے کے اپنے فعل (عَلَّمَ) کا مصدر (تَعْلِيمًا) منصوب ہو کر آئے تو وہ مفعول مطلق ہوتا ہے — یہ کام کی شدت یا انداز بتاتا ہے۔',
    relatedLessonId: 'mi-06',
    relatedLessonLabelUrdu: 'سبق 06: مفعول مطلق',
    quizOptionsUrdu: ['ظرف زمان', 'خبرِ کَانَ', 'مفعول مطلق + صفت'],
    correctOptionIndex: 2,
  },
  {
    id: 'tk-10',
    arabic: 'يَوْمَ الْجُمُعَةِ',
    tarkeebNameUrdu: 'مفعول فیہ (ظرفِ زمان)',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر) + مجرور',
    clueQuestionUrdu: '’’کب؟‘‘ کا جواب',
    explanationUrdu:
      'وقت بتانے والا لفظ (يَوْمَ) ظرفِ زمان ہے اور منصوب ہوتا ہے؛ اس کے بعد الْجُمُعَةِ مضاف الیہ مجرور ہے۔',
    relatedLessonId: 'mi-07',
    relatedLessonLabelUrdu: 'سبق 07: مفعول لأجلہ و معہ',
    quizOptionsUrdu: ['مفعول فیہ / ظرفِ زمان', 'مفعول مطلق', 'منادیٰ'],
    correctOptionIndex: 0,
  },
  {
    id: 'tk-11',
    arabic: 'أَمَامَ الْمَدْرَسَةِ',
    tarkeebNameUrdu: 'مفعول فیہ (ظرفِ مکان)',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر) + مجرور',
    clueQuestionUrdu: '’’کہاں؟‘‘ کا جواب',
    explanationUrdu:
      'جگہ یا سمت بتانے والا لفظ (أَمَامَ = کے سامنے) ظرفِ مکان ہے اور منصوب ہوتا ہے؛ الْمَدْرَسَةِ مضاف الیہ ہے۔',
    relatedLessonId: 'mi-07',
    relatedLessonLabelUrdu: 'سبق 07: مفعول لأجلہ و معہ',
    quizOptionsUrdu: ['حال', 'مفعول فیہ / ظرفِ مکان', 'تاکید'],
    correctOptionIndex: 1,
  },
  {
    id: 'tk-12',
    arabic: 'رَغْبَةً',
    tarkeebNameUrdu: 'مفعول لأجلہ',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر)',
    clueQuestionUrdu: '’’کیوں؟ / کس وجہ سے؟‘‘',
    explanationUrdu:
      'جب کوئی دلی جذبے والا مصدر (شوق، ڈر، عزت) کام کی وجہ بتائے تو وہ مفعول لأجلہ ہوتا ہے اور منصوب آتا ہے۔',
    relatedLessonId: 'mi-07',
    relatedLessonLabelUrdu: 'سبق 07: مفعول لأجلہ و معہ',
    quizOptionsUrdu: ['مفعول معہ', 'خبرِ إِنَّ', 'مفعول لأجلہ (وجہ)'],
    correctOptionIndex: 2,
  },
  {
    id: 'tk-13',
    arabic: 'فِي الْخَيْرِ',
    tarkeebNameUrdu: 'جار و مجرور',
    category: 'majrur',
    categoryLabelUrdu: 'مجرور (زیر)',
    clueQuestionUrdu: 'حرفِ جر کے بعد والا لفظ',
    explanationUrdu:
      'فِي حرفِ جر ہے اور اس کے بعد آنے والا ہر اسم (الْخَيْرِ) لازماً مجرور یعنی زیر والا ہوتا ہے؛ یہاں یہ رَغْبَةً سے جڑا ہے (رَغِبَ فِي)۔',
    relatedLessonId: 'mi-16',
    relatedLessonLabelUrdu: 'سبق 16: حروفِ جر مع افعال',
    quizOptionsUrdu: ['جار و مجرور', 'مفعول بہ', 'تمییز'],
    correctOptionIndex: 0,
  },
  {
    id: 'tk-14',
    arabic: 'وَهُوَ مُبْتَسِمٌ',
    trailingPunct: '؛',
    tarkeebNameUrdu: 'حال (جملہ اسمیہ حالیہ)',
    category: 'marfu',
    categoryLabelUrdu: 'مبتدا و خبر (محلاً منصوب حال)',
    clueQuestionUrdu: '’’کس حالت میں؟‘‘ (ہوتے ہوئے)',
    explanationUrdu:
      'یہ وَاو ’’واوِ حالیہ‘‘ ہے۔ هُوَ مبتدا اور مُبْتَسِمٌ خبر — پورا جملہ مل کر استاد کی حالت (مسکراتے ہوئے) بتا رہا ہے۔',
    relatedLessonId: 'mi-08',
    relatedLessonLabelUrdu: 'سبق 08: حال و تمییز',
    quizOptionsUrdu: ['مفعول مطلق', 'جملہ حالیہ (حال)', 'جوابِ شرط'],
    correctOptionIndex: 1,
  },
  {
    id: 'tk-15',
    arabic: 'فَجَاءُوا',
    tarkeebNameUrdu: 'فعل + فاعل (ضمیر واو)',
    category: 'marfu',
    categoryLabelUrdu: 'فاعل (محلاً مرفوع)',
    clueQuestionUrdu: '’’کون آئے؟‘‘',
    explanationUrdu:
      'عربی میں فاعل ہمیشہ الگ نام نہیں ہوتا — یہاں جَاءُوا کے اندر لگا ہوا وَاو (و) خود ’’وہ سب‘‘ فاعل ہے۔',
    relatedLessonId: 'mi-01',
    relatedLessonLabelUrdu: 'سبق 01: مبتدا و خبر',
    quizOptionsUrdu: ['مضاف الیہ', 'مفعول بہ', 'فعل + فاعل (ضمیر واو)'],
    correctOptionIndex: 2,
  },
  {
    id: 'tk-16',
    arabic: 'وَالْفَجْرَ',
    tarkeebNameUrdu: 'مفعول معہ',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر)',
    clueQuestionUrdu: '’’کس کے ساتھ؟‘‘ (واوِ معیت)',
    explanationUrdu:
      'فجر (صبح) خود چل کر نہیں آ سکتی، اس لیے یہاں وَ عطف نہیں بلکہ ’’کے ساتھ‘‘ کے معنی میں واوِ معیت ہے — اور اس کے بعد اسم منصوب ہوتا ہے۔',
    relatedLessonId: 'mi-07',
    relatedLessonLabelUrdu: 'سبق 07: مفعول لأجلہ و معہ',
    quizOptionsUrdu: ['مفعول معہ (منصوب)', 'معطوف مرفوع', 'مبتدا'],
    correctOptionIndex: 0,
  },
  {
    id: 'tk-17',
    arabic: 'وَصَارُوا',
    tarkeebNameUrdu: 'فعل ناقص (اخواتِ کَانَ) + اسم',
    category: 'verb-particle',
    categoryLabelUrdu: 'فعل ناقص + اسم مرفوع',
    clueQuestionUrdu: '’’ہو گئے‘‘ (حالت بدلنا)',
    explanationUrdu:
      'صَارَ، کَانَ کی بہن ہے جو تبدیلی بتاتی ہے۔ اس کے ساتھ لگا ہوا واوِ جمع اس کا اسم ہے جو محلاً مرفوع ہے۔',
    relatedLessonId: 'mi-03',
    relatedLessonLabelUrdu: 'سبق 03: کَانَ اور اخواتہا',
    quizOptionsUrdu: ['منادیٰ', 'فعل ناقص (اخواتِ کَانَ)', 'مستثنیٰ'],
    correctOptionIndex: 1,
  },
  {
    id: 'tk-18',
    arabic: 'أَكْثَرَ',
    tarkeebNameUrdu: 'خبرِ صَارَ (اسمِ تفضیل)',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (غیر منصرف)',
    clueQuestionUrdu: '’’زیادہ / بڑھ کر‘‘',
    explanationUrdu:
      'صَارَ کی خبر ہمیشہ منصوب ہوتی ہے۔ أَكْثَرَ اسمِ تفضیل اور غیر منصرف ہے، اس لیے اس پر ایک زبر آیا ہے (تنوین نہیں!)۔',
    relatedLessonId: 'mi-14',
    relatedLessonLabelUrdu: 'سبق 14: اسمِ تفضیل و موازنہ',
    quizOptionsUrdu: ['مضاف الیہ مجرور', 'فاعل مرفوع', 'خبرِ صَارَ (منصوب)'],
    correctOptionIndex: 2,
  },
  {
    id: 'tk-19',
    arabic: 'تَجْرِبَةً',
    trailingPunct: '،',
    tarkeebNameUrdu: 'تمییز',
    category: 'mansub',
    categoryLabelUrdu: 'منصوب (زبر)',
    clueQuestionUrdu: '’’کس چیز میں زیادہ؟‘‘ (کے لحاظ سے)',
    explanationUrdu:
      'أَكْثَرَ سے ابہام تھا کہ کس چیز میں زیادہ؟ تَجْرِبَةً (تجربے کے لحاظ سے) نے بات بالکل صاف کر دی — یہی تمییز ہے اور ہمیشہ نکرہ منصوب ہوتی ہے۔',
    relatedLessonId: 'mi-08',
    relatedLessonLabelUrdu: 'سبق 08: حال و تمییز',
    quizOptionsUrdu: ['تمییز (منصوب)', 'صفت', 'جار مجرور'],
    correctOptionIndex: 0,
  },
  {
    id: 'tk-20',
    arabic: 'إِنْ تَجْتَهِدْ تَنْجَحْ',
    trailingPunct: '!',
    tarkeebNameUrdu: 'جملہ شرطیہ جازمہ',
    category: 'verb-particle',
    categoryLabelUrdu: 'دو مضارع مجزوم (سکون)',
    clueQuestionUrdu: '’’اگر… تو‘‘',
    explanationUrdu:
      'إِنْ جازمہ حرفِ شرط ہے۔ اس نے دونوں فعل مضارع — فعلِ شرط (تَجْتَهِدْ) اور جوابِ شرط (تَنْجَحْ) — کو جزم (سکون) دے دیا ہے۔',
    relatedLessonId: 'mi-11',
    relatedLessonLabelUrdu: 'سبق 11: ادواتِ شرط جازمہ',
    quizOptionsUrdu: ['حال و ذوالحال', 'جملہ شرطیہ جازمہ', 'تعجب و مدح'],
    correctOptionIndex: 1,
  },
];

interface TarkeebMasterCardProps {
  onOpenLesson: (lessonId: string) => void;
  onClose: () => void;
  readAloud: {
    playingKey: string | null;
    loadingKey: string | null;
    onToggle: (params: { key: string; text: string; lang: ReadAloudLang }) => void | Promise<void>;
  };
}

export const TarkeebMasterCard: React.FC<TarkeebMasterCardProps> = ({
  onOpenLesson,
  onClose,
  readAloud,
}) => {
  const [selectedId, setSelectedId] = useState<string>(MASTER_TOKENS[0].id);
  const [categoryFilter, setCategoryFilter] = useState<IrabCategory | 'all'>('all');
  const [mode, setMode] = useState<'explore' | 'quiz'>('explore');
  const [showFullTable, setShowFullTable] = useState(false);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelection, setQuizSelection] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnsweredCount, setQuizAnsweredCount] = useState(0);

  const activeToken = useMemo(
    () => MASTER_TOKENS.find((t) => t.id === selectedId) || MASTER_TOKENS[0],
    [selectedId],
  );

  const quizToken = MASTER_TOKENS[quizIndex % MASTER_TOKENS.length];
  const quizIsCorrect =
    quizSelection !== null && quizSelection === quizToken.correctOptionIndex;

  const handleSelectToken = (id: string) => {
    setSelectedId(id);
    if (mode === 'quiz') {
      const idx = MASTER_TOKENS.findIndex((t) => t.id === id);
      if (idx >= 0) {
        setQuizIndex(idx);
        setQuizSelection(null);
      }
    }
  };

  const handlePickOption = (optIdx: number) => {
    if (quizSelection !== null) return;
    setQuizSelection(optIdx);
    setQuizAnsweredCount((c) => c + 1);
    if (optIdx === quizToken.correctOptionIndex) {
      setQuizScore((s) => s + 1);
    }
  };

  const handleNextQuiz = () => {
    const nextIdx = (quizIndex + 1) % MASTER_TOKENS.length;
    setQuizIndex(nextIdx);
    setSelectedId(MASTER_TOKENS[nextIdx].id);
    setQuizSelection(null);
  };

  const handleResetQuiz = () => {
    setQuizIndex(0);
    setSelectedId(MASTER_TOKENS[0].id);
    setQuizSelection(null);
    setQuizScore(0);
    setQuizAnsweredCount(0);
  };

  const currentHighlightedId = mode === 'quiz' ? quizToken.id : activeToken.id;

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header */}
      <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-[var(--bg-surface)] to-amber-500/[0.06] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 flex-1 min-w-[240px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-4 w-4" />
              </span>
              <h2 className="font-urdu text-2xl sm:text-3xl font-bold text-[var(--text-main)] leading-relaxed">
                جملۂ جامعہ — ایک جملے میں پوری گرامر!
              </h2>
            </div>
            <p className="font-urdu text-sm sm:text-base text-[var(--text-muted)] leading-8">
              صرف یہ ایک خوبصورت عربی جملہ یاد کر لیں — اس کے اندر 20 اہم نحوی ترکیبیں چھپی ہوئی ہیں۔ کسی بھی لفظ پر کلک کریں اور نیچے اس کا آسان اردو قاعدہ دیکھیں، یا ’’خود کو آزمائیں‘‘ موڈ میں ٹیسٹ دیں!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-3.5 py-2 font-urdu text-sm font-medium text-[var(--text-main)] hover:border-emerald-500/40"
          >
            <X className="h-3.5 w-3.5" />
            سبق پر واپس
          </button>
        </div>

        {/* Mode Switch & Audio */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-color)] pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('explore')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-urdu text-sm font-semibold transition-colors ${
                mode === 'explore'
                  ? 'bg-emerald-600 text-white'
                  : 'border border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
              }`}
            >
              <Eye className="h-4 w-4" />
              دیکھیں اور سمجھیں
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('quiz');
                setQuizSelection(null);
                setSelectedId(quizToken.id);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-urdu text-sm font-semibold transition-colors ${
                mode === 'quiz'
                  ? 'bg-violet-600 text-white'
                  : 'border border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
              خود کو آزمائیں (ٹیسٹ)
            </button>
            <button
              type="button"
              onClick={() => setShowFullTable((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-urdu text-xs sm:text-sm font-semibold transition-colors ${
                showFullTable
                  ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                  : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
              }`}
            >
              <Table2 className="h-4 w-4" />
              {showFullTable ? 'ٹیبل چھپائیں' : 'مکمل 20 ترکیبیں'}
            </button>
          </div>

          <ReadAloudButton
            audioKey="mi-master-full"
            text={FULL_MASTER_SENTENCE}
            lang="ar-SA"
            label="پورا جملہ سنیں"
            playingKey={readAloud.playingKey}
            loadingKey={readAloud.loadingKey}
            onToggle={readAloud.onToggle}
          />
        </div>
      </div>

      {/* Category Filter Legend */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-3.5 flex flex-wrap items-center gap-2">
        <span className="font-urdu text-xs font-bold text-[var(--text-muted)] ml-1">
          اعراب کے رنگ:
        </span>
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`rounded-xl px-3 py-1 font-urdu text-xs border transition-colors ${
            categoryFilter === 'all'
              ? 'border-stone-800 bg-stone-800 text-white dark:border-stone-200 dark:bg-stone-100 dark:text-stone-900'
              : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
          }`}
        >
          سب دکھائیں ({MASTER_TOKENS.length})
        </button>
        {(Object.keys(CATEGORY_STYLES) as IrabCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-xl px-3 py-1 font-urdu text-xs border transition-colors ${
              categoryFilter === cat
                ? CATEGORY_STYLES[cat].chipActive
                : CATEGORY_STYLES[cat].chip
            }`}
          >
            {CATEGORY_STYLES[cat].labelUrdu}
          </button>
        ))}
      </div>

      {/* Interactive Clickable Master Sentence */}
      <section className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 leading-[2.4]">
          {MASTER_TOKENS.map((tok) => {
            const isSelected = tok.id === currentHighlightedId;
            const isDimmed = categoryFilter !== 'all' && tok.category !== categoryFilter;
            const styleObj = CATEGORY_STYLES[tok.category];
            return (
              <span key={tok.id} className="inline-flex items-baseline gap-0.5">
                <button
                  type="button"
                  onClick={() => handleSelectToken(tok.id)}
                  className={`rounded-xl border px-3 py-1.5 font-arabic text-2xl sm:text-[26px] font-medium transition-all ${
                    isSelected
                      ? styleObj.chipActive
                      : styleObj.chip
                  } ${isDimmed ? 'opacity-25 hover:opacity-80' : ''}`}
                >
                  {tok.arabic}
                </button>
                {tok.trailingPunct && (
                  <span className="font-arabic text-2xl text-[var(--text-muted)] pl-0.5">
                    {tok.trailingPunct}
                  </span>
                )}
              </span>
            );
          })}
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4">
          <span className="font-urdu text-xs font-bold text-[var(--text-muted)] block mb-1">
            پورا آسان اردو ترجمہ:
          </span>
          <p className="font-urdu text-base leading-9 text-[var(--text-main)]">
            ’’اے علم کے طالب! بے شک ہمارے دانا استاد نے خالد کے سوا تمام طلبہ کو جمعہ کے دن مدرسے کے سامنے بھلائی کے شوق میں مسکراتے ہوئے خوب اچھی تعلیم دی؛ پس وہ فجر کے وقت آ گئے اور زیادہ تجربہ کار ہو گئے — اگر تم محنت کرو گے تو کامیاب ہو جاؤ گے!‘‘
          </p>
        </div>
      </section>

      {/* Active Token Inspector OR Quiz Mode */}
      {mode === 'explore' ? (
        <section className="rounded-3xl border border-emerald-500/30 bg-[var(--bg-surface)] p-5 sm:p-6 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5 flex-1 min-w-[220px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-arabic text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                  {activeToken.arabic}
                </span>
                <span
                  className={`rounded-lg border px-2.5 py-0.5 font-urdu text-xs font-semibold ${CATEGORY_STYLES[activeToken.category].badge}`}
                >
                  {activeToken.categoryLabelUrdu}
                </span>
              </div>
              <p className="font-urdu text-xl font-bold text-[var(--text-main)]">
                ترکیب: {activeToken.tarkeebNameUrdu}
              </p>
            </div>
            <ReadAloudButton
              audioKey={`mi-tok-${activeToken.id}`}
              text={activeToken.arabic}
              lang="ar-SA"
              label="لفظ سنیں"
              playingKey={readAloud.playingKey}
              loadingKey={readAloud.loadingKey}
              onToggle={readAloud.onToggle}
            />
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 px-4 py-2.5 font-urdu text-sm sm:text-base text-amber-900 dark:text-amber-200">
            آسان سوال / پہچان: <strong>{activeToken.clueQuestionUrdu}</strong>
          </div>

          <p className="font-urdu text-base leading-9 text-[var(--text-main)]">
            {activeToken.explanationUrdu}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const idx = MASTER_TOKENS.findIndex((t) => t.id === activeToken.id);
                  const prev = MASTER_TOKENS[(idx - 1 + MASTER_TOKENS.length) % MASTER_TOKENS.length];
                  setSelectedId(prev.id);
                }}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-3 py-1.5 font-urdu text-xs font-semibold text-[var(--text-main)] hover:border-emerald-500/40"
              >
                پچھلا لفظ
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = MASTER_TOKENS.findIndex((t) => t.id === activeToken.id);
                  const next = MASTER_TOKENS[(idx + 1) % MASTER_TOKENS.length];
                  setSelectedId(next.id);
                }}
                className="rounded-xl bg-emerald-600 px-3.5 py-1.5 font-urdu text-xs font-semibold text-white hover:bg-emerald-700"
              >
                اگلا لفظ ({MASTER_TOKENS.findIndex((t) => t.id === activeToken.id) + 1}/{MASTER_TOKENS.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenLesson(activeToken.relatedLessonId)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1.5 font-urdu text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/20"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {activeToken.relatedLessonLabelUrdu} کھولیں
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-violet-500/35 bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-urdu text-lg font-bold text-violet-800 dark:text-violet-200">
              <HelpCircle className="h-5 w-5" />
              ترکیب ٹیسٹ ({quizIndex + 1} / {MASTER_TOKENS.length})
            </h3>
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-emerald-500/10 px-3 py-1 font-urdu text-xs font-bold text-emerald-700 dark:text-emerald-300">
                اسکور: {quizScore} / {quizAnsweredCount}
              </span>
              <button
                type="button"
                onClick={handleResetQuiz}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-2.5 py-1 font-urdu text-xs text-[var(--text-muted)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                دوبارہ
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4 text-center space-y-1">
            <p className="font-urdu text-sm text-[var(--text-muted)]">
              اوپر جملے میں نمایاں کیے گئے اس حصے کی ترکیب کیا ہے؟
            </p>
            <p className="font-arabic text-3xl sm:text-4xl font-bold text-violet-700 dark:text-violet-300">
              {quizToken.arabic}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {quizToken.quizOptionsUrdu.map((opt, idx) => {
              const isPicked = quizSelection === idx;
              const isAnswer = idx === quizToken.correctOptionIndex;
              let cls =
                'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-main)] hover:border-violet-500/50';
              if (quizSelection !== null) {
                if (isAnswer) {
                  cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-bold';
                } else if (isPicked && !isAnswer) {
                  cls = 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300';
                } else {
                  cls = 'border-[var(--border-color)] bg-[var(--bg-main)] opacity-50';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={quizSelection !== null}
                  onClick={() => handlePickOption(idx)}
                  className={`rounded-2xl border px-4 py-3 font-urdu text-sm sm:text-base transition-all text-center ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {quizSelection !== null && (
            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                quizIsCorrect
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : 'border-amber-500/35 bg-amber-500/10'
              }`}
            >
              <div className="flex items-center gap-2 font-urdu text-sm font-bold text-[var(--text-main)]">
                {quizIsCorrect ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                {quizIsCorrect ? 'ماشاء اللہ! بالکل درست جواب!' : `درست جواب: ${quizToken.quizOptionsUrdu[quizToken.correctOptionIndex]}`}
              </div>
              <p className="font-urdu text-sm sm:text-base leading-8 text-[var(--text-main)]">
                {quizToken.explanationUrdu}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleNextQuiz}
                  className="rounded-xl bg-violet-600 px-4 py-1.5 font-urdu text-xs font-semibold text-white hover:bg-violet-700"
                >
                  اگلا سوال
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLesson(quizToken.relatedLessonId)}
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-[var(--bg-surface)] px-3 py-1.5 font-urdu text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {quizToken.relatedLessonLabelUrdu}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Full 20-Row Cheat-Sheet Table */}
      {showFullTable && (
        <section className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h3 className="font-urdu text-lg font-bold text-[var(--text-main)]">
            مکمل ترکیب چارٹ (دہرائی کے لیے)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] font-urdu text-xs text-[var(--text-muted)]">
                  <th className="py-2 px-3">#</th>
                  <th className="py-2 px-3">عربی حصہ</th>
                  <th className="py-2 px-3">ترکیب / قاعدہ</th>
                  <th className="py-2 px-3">اعراب</th>
                  <th className="py-2 px-3">آسان پہچان</th>
                </tr>
              </thead>
              <tbody>
                {MASTER_TOKENS.map((tok, i) => (
                  <tr
                    key={tok.id}
                    onClick={() => {
                      setMode('explore');
                      setSelectedId(tok.id);
                    }}
                    className={`cursor-pointer border-b border-[var(--border-color)]/60 last:border-0 transition-colors hover:bg-emerald-500/5 ${
                      tok.id === activeToken.id ? 'bg-emerald-500/10' : ''
                    }`}
                  >
                    <td className="py-2 px-3 text-xs text-[var(--text-muted)]">{i + 1}</td>
                    <td className="py-2 px-3 font-arabic text-xl text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                      {tok.arabic}
                    </td>
                    <td className="py-2 px-3 font-urdu text-sm font-semibold text-[var(--text-main)] whitespace-nowrap">
                      {tok.tarkeebNameUrdu}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-block rounded-lg border px-2 py-0.5 font-urdu text-[11px] whitespace-nowrap ${CATEGORY_STYLES[tok.category].badge}`}
                      >
                        {tok.categoryLabelUrdu}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-urdu text-sm text-[var(--text-muted)]">
                      {tok.clueQuestionUrdu}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
