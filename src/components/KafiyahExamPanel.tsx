import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  KAFIYAH_EXAM_CATEGORIES,
  KAFIYAH_EXAM_QUESTIONS,
  type KafiyahExamQuestion,
} from '../data/kafiyahExamQuestions';
import { KAFIYAH_LESSONS } from '../data/kafiyahCurriculum';
import { ReadAloudButton } from './ReadAloudControls';
import type { ReadAloudLang } from '../hooks/useReadAloud';

interface KafiyahExamPanelProps {
  currentLessonId: string;
  onlyCurrentLessonDefault?: boolean;
  customQuestions: KafiyahExamQuestion[];
  customYearsMap: Record<string, string[]>;
  onAddCustomQuestion: (q: KafiyahExamQuestion) => void;
  onDeleteCustomQuestion: (id: string) => void;
  onAddYearTag: (questionId: string, year: string) => void;
  onRemoveYearTag: (questionId: string, year: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onClose: () => void;
  readAloud: {
    playingKey: string | null;
    loadingKey: string | null;
    onToggle: (params: { key: string; text: string; lang: ReadAloudLang }) => void | Promise<void>;
  };
}

export const KafiyahExamPanel: React.FC<KafiyahExamPanelProps> = ({
  currentLessonId,
  onlyCurrentLessonDefault = false,
  customQuestions,
  customYearsMap,
  onAddCustomQuestion,
  onDeleteCustomQuestion,
  onAddYearTag,
  onRemoveYearTag,
  onOpenLesson,
  onClose,
  readAloud,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [onlyWithYears, setOnlyWithYears] = useState(false);
  const [onlyCurrentLesson, setOnlyCurrentLesson] = useState(onlyCurrentLessonDefault);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(['keq-01']));
  const [taggingId, setTaggingId] = useState<string | null>(null);
  const [newYearInput, setNewYearInput] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [formQuestion, setFormQuestion] = useState('');
  const [formAnswer, setFormAnswer] = useState('');
  const [formTarkeeb, setFormTarkeeb] = useState('');
  const [formYear, setFormYear] = useState('');
  const [formCategory, setFormCategory] = useState<string>(KAFIYAH_EXAM_CATEGORIES[0]);
  const [formLessonId, setFormLessonId] = useState<string>(currentLessonId);
  const [formError, setFormError] = useState('');

  const lessonTitleMap = useMemo(() => {
    const map = new Map<string, { order: string; titleUrdu: string }>();
    for (const l of KAFIYAH_LESSONS) {
      map.set(l.id, { order: l.order, titleUrdu: l.titleUrdu });
    }
    return map;
  }, []);

  const allQuestions = useMemo(() => {
    const merged: (KafiyahExamQuestion & { isCustom?: boolean; combinedYears: string[] })[] = [];
    for (const q of customQuestions) {
      const extra = customYearsMap[q.id] || [];
      merged.push({
        ...q,
        isCustom: true,
        combinedYears: Array.from(new Set([...q.years, ...extra])),
      });
    }
    for (const q of KAFIYAH_EXAM_QUESTIONS) {
      const extra = customYearsMap[q.id] || [];
      merged.push({
        ...q,
        isCustom: false,
        combinedYears: Array.from(new Set([...q.years, ...extra])),
      });
    }
    return merged;
  }, [customQuestions, customYearsMap]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (onlyCurrentLesson && item.relatedLessonId !== currentLessonId) return false;
      if (onlyWithYears && item.combinedYears.length === 0) return false;
      if (categoryFilter !== 'all' && item.categoryUrdu !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.questionUrdu.toLowerCase().includes(q) ||
        item.answerSummaryUrdu.toLowerCase().includes(q) ||
        item.categoryUrdu.toLowerCase().includes(q) ||
        (item.questionArabic || '').includes(q) ||
        (item.tarkeebHintUrdu || '').toLowerCase().includes(q) ||
        item.combinedYears.some((y) => y.toLowerCase().includes(q))
      );
    });
  }, [allQuestions, searchQuery, categoryFilter, onlyWithYears, onlyCurrentLesson, currentLessonId]);

  const totalWithYears = useMemo(
    () => allQuestions.filter((q) => q.combinedYears.length > 0).length,
    [allQuestions],
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveYear = (questionId: string) => {
    const cleaned = newYearInput.trim();
    if (!cleaned) return;
    onAddYearTag(questionId, cleaned);
    setNewYearInput('');
    setTaggingId(null);
  };

  const handleSubmitNewQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestion.trim() || !formAnswer.trim()) {
      setFormError('براہ کرم سوال اور جواب دونوں تحریر کریں۔');
      return;
    }
    const years = formYear
      .split(/[,،\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const created: KafiyahExamQuestion = {
      id: `kcustom-${Date.now()}`,
      relatedLessonId: formLessonId || currentLessonId,
      categoryUrdu: formCategory,
      questionUrdu: formQuestion.trim(),
      answerSummaryUrdu: formAnswer.trim(),
      tarkeebHintUrdu: formTarkeeb.trim() || undefined,
      sourceType: years.length > 0 ? 'verified-year' : 'high-frequency',
      years,
      paperNoteUrdu: 'صارف کا شامل کردہ امتحانی سوال (وفاق المدارس / مدرسہ پیپر)',
    };
    onAddCustomQuestion(created);
    setExpandedIds((prev) => new Set(prev).add(created.id));
    setFormQuestion('');
    setFormAnswer('');
    setFormTarkeeb('');
    setFormYear('');
    setFormError('');
    setShowAddForm(false);
  };

  const currentLessonMeta = lessonTitleMap.get(currentLessonId);

  return (
    <section
      aria-label="امتحانی سوالات — الکافیہ (وفاق المدارس)"
      className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* Panel Header */}
      <div className="mb-6 rounded-xl border border-stone-200/90 bg-white p-5 dark:border-emerald-900/60 dark:bg-[#11241C]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-[240px] flex-1 text-right" dir="rtl">
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
              <FileText className="h-4 w-4" />
              <span className="font-urdu font-semibold">
                وفاق المدارس العربیہ — الورقة الرابعة (في النحو / الكافية)
              </span>
            </div>
            <h2 className="font-urdu text-2xl font-bold text-stone-900 dark:text-stone-100">
              الكافية في النحو — امتحانی سوالات و جوابات
            </h2>
            <p className="font-urdu mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              متنِ کافیہ اور شرحِ جامی کے امتحانی سوالات مع مختصر جواب، نحوی ترکیب اور متعلقہ سبق کے براہِ راست ربط کے ساتھ۔
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-900 px-3 py-2 font-urdu text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>نیا سوال / سال شامل کریں</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-2 font-urdu text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-200 dark:hover:bg-emerald-900/40"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>سبق پر واپس جائیں</span>
            </button>
          </div>
        </div>

        {/* Verified Source Notice */}
        <div
          dir="rtl"
          className="mt-4 rounded-lg border border-emerald-200/90 bg-emerald-50/70 px-4 py-2.5 font-urdu text-xs leading-relaxed text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200"
        >
          <strong>تصدیق شدہ ماخذ (سن <span className="font-mono-tabular">1427ھ</span> تا <span className="font-mono-tabular">1438ھ</span>):</strong>{' '}
          یہ سال وفاق المدارس العربیہ پاکستان کے شائع کردہ حل شدہ پرچہ جات{' '}
          <strong>’’الجواب للخاصۃ للبنین — الورقة الرابعة: في النحو‘‘</strong> (مکتبہ زکریا ملتان، بذریعہ{' '}
          <span className="font-mono-tabular">archive.org</span>) سے تصدیق کر کے درج کیے گئے ہیں۔ بعد کے سال یا اپنے مدرسے کے سوالات آپ <strong>’’+ سال‘‘</strong> بٹن سے محفوظ کر سکتے ہیں۔ باقی نصابی سوالات شفاف طور پر <strong>’’اہم امتحانی سوال‘‘</strong> کی حیثیت سے شامل ہیں (کوئی فرضی سال درج نہیں کیا گیا)۔
        </div>
      </div>

      {/* Add Custom Question Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitNewQuestion}
          dir="rtl"
          className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 dark:border-emerald-800/60 dark:bg-[#0F241B]"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-urdu text-base font-bold text-emerald-950 dark:text-emerald-200">
              اپنا امتحانی سوال اور سال شامل کریں
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-md p-1 text-stone-500 hover:bg-stone-200/70 dark:text-stone-400"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-urdu mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
                باب / زمرہ
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-urdu text-xs text-stone-900 dark:border-emerald-800 dark:bg-[#11241C] dark:text-stone-100"
              >
                {KAFIYAH_EXAM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-urdu mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
                متعلقہ سبق
              </label>
              <select
                value={formLessonId}
                onChange={(e) => setFormLessonId(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-urdu text-xs text-stone-900 dark:border-emerald-800 dark:bg-[#11241C] dark:text-stone-100"
              >
                {KAFIYAH_LESSONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.order} — {l.titleUrdu}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label className="font-urdu mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              سال (مثلاً: 1444ھ، 1445ھ یا 2024)
            </label>
            <input
              type="text"
              value={formYear}
              onChange={(e) => setFormYear(e.target.value)}
              placeholder="1445ھ, 2024"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-urdu text-xs text-stone-900 dark:border-emerald-800 dark:bg-[#11241C] dark:text-stone-100"
            />
          </div>

          <div className="mt-3">
            <label className="font-urdu mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              سوال *
            </label>
            <textarea
              rows={2}
              value={formQuestion}
              onChange={(e) => setFormQuestion(e.target.value)}
              placeholder="پرچے کا سوال یہاں لکھیں..."
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-urdu text-sm text-stone-900 dark:border-emerald-800 dark:bg-[#11241C] dark:text-stone-100"
            />
          </div>

          <div className="mt-3">
            <label className="font-urdu mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              مختصر جواب / خلاصہ *
            </label>
            <textarea
              rows={3}
              value={formAnswer}
              onChange={(e) => setFormAnswer(e.target.value)}
              placeholder="اہم نکات اور جواب یہاں لکھیں..."
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-urdu text-sm text-stone-900 dark:border-emerald-800 dark:bg-[#11241C] dark:text-stone-100"
            />
          </div>

          <div className="mt-3">
            <label className="font-urdu mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              نحوی ترکیب / عبارت اشارہ (اختیاری)
            </label>
            <input
              type="text"
              value={formTarkeeb}
              onChange={(e) => setFormTarkeeb(e.target.value)}
              placeholder="مثلاً: زيد مبتدا مرفوع..."
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-urdu text-xs text-stone-900 dark:border-emerald-800 dark:bg-[#11241C] dark:text-stone-100"
            />
          </div>

          {formError && (
            <p className="font-urdu mt-2 text-xs text-red-700 dark:text-red-400">{formError}</p>
          )}

          <div className="mt-4 flex items-center gap-2">
            <button
              type="submit"
              className="rounded-lg bg-emerald-900 px-4 py-2 font-urdu text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
            >
              محفوظ کریں
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 font-urdu text-xs text-stone-700 dark:border-emerald-900 dark:bg-[#11241C] dark:text-stone-300"
            >
              منسوخ
            </button>
          </div>
        </form>
      )}

      {/* Filters Toolbar */}
      <div className="mb-5 space-y-3 rounded-xl border border-stone-200/90 bg-white p-4 dark:border-emerald-900/60 dark:bg-[#11241C]">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search question or year / سوال، عبارت یا سال تلاش کریں"
              className="w-full rounded-lg border border-stone-200 bg-[#FAF9F6] py-2 pl-9 pr-3 font-urdu text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-100"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyCurrentLesson((v) => !v)}
            className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-2 font-urdu text-xs font-medium transition-colors ${
              onlyCurrentLesson
                ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                : 'border-stone-200 bg-[#FAF9F6] text-stone-700 dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-200'
            }`}
          >
            صرف سبق {currentLessonMeta?.order || ''}
          </button>

          <button
            type="button"
            onClick={() => setOnlyWithYears((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 font-urdu text-xs font-medium transition-colors ${
              onlyWithYears
                ? 'border-amber-700 bg-amber-700 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-amber-950'
                : 'border-stone-200 bg-[#FAF9F6] text-stone-700 dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-200'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>سال والے ({totalWithYears})</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5" dir="rtl">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-md px-2.5 py-1 font-urdu text-xs transition-colors ${
              categoryFilter === 'all'
                ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-emerald-950/60 dark:text-stone-300'
            }`}
          >
            تمام ({allQuestions.length})
          </button>
          {KAFIYAH_EXAM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-2.5 py-1 font-urdu text-xs transition-colors ${
                categoryFilter === cat
                  ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-emerald-950/60 dark:text-stone-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Questions List */}
      {filteredQuestions.length === 0 ? (
        <div
          dir="rtl"
          className="rounded-xl border border-stone-200/90 bg-white px-6 py-10 text-center font-urdu text-sm text-stone-500 dark:border-emerald-900/60 dark:bg-[#11241C] dark:text-stone-400"
        >
          اس فلٹر یا تلاش کے مطابق کوئی سوال نہیں ملا۔ فلٹر تبدیل کریں یا ’’نیا سوال / سال شامل کریں‘‘ استعمال کریں۔
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredQuestions.map((item, idx) => {
            const expanded = expandedIds.has(item.id);
            const lessonMeta = lessonTitleMap.get(item.relatedLessonId);
            const isTagging = taggingId === item.id;

            return (
              <article
                key={item.id}
                dir="rtl"
                className="rounded-xl border border-stone-200/90 bg-white p-5 transition-colors hover:border-emerald-700/35 dark:border-emerald-900/60 dark:bg-[#11241C]"
              >
                {/* Top metadata row */}
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-tabular rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-emerald-950/80 dark:text-stone-300">
                      #{idx + 1}
                    </span>
                    <span className="font-urdu font-semibold text-emerald-800 dark:text-emerald-300">
                      {item.categoryUrdu}
                    </span>
                    <span className="text-stone-300 dark:text-emerald-800">·</span>
                    <span className="font-urdu text-[11px] text-stone-500 dark:text-stone-400">
                      {item.paperNoteUrdu || 'اہم امتحانی سوال'}
                    </span>
                  </div>

                  {/* Year tags + Add year button */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.combinedYears.map((yr) => {
                      const isRemovable =
                        Boolean(item.isCustom) || (customYearsMap[item.id] || []).includes(yr);
                      return (
                        <span
                          key={yr}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200"
                        >
                          <Calendar className="h-3 w-3" />
                          <span>{yr}</span>
                          {isRemovable && (
                            <button
                              type="button"
                              onClick={() => onRemoveYearTag(item.id, yr)}
                              title="سال ہٹائیں"
                              aria-label={`Remove year ${yr}`}
                              className="opacity-60 hover:opacity-100"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </span>
                      );
                    })}

                    {item.combinedYears.length === 0 && (
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 font-urdu text-[11px] text-stone-500 dark:bg-emerald-950/60 dark:text-stone-400">
                        اہم امتحانی سوال
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setTaggingId(isTagging ? null : item.id);
                        setNewYearInput('');
                      }}
                      className="inline-flex items-center gap-0.5 rounded-md border border-dashed border-emerald-700/50 px-2 py-0.5 font-urdu text-[11px] font-medium text-emerald-800 hover:bg-emerald-50 dark:border-emerald-600/60 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
                    >
                      <Plus className="h-3 w-3" />
                      <span>سال</span>
                    </button>

                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomQuestion(item.id)}
                        title="سوال حذف کریں"
                        aria-label="Delete custom question"
                        className="rounded-md p-1 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Add Year Input */}
                {isTagging && (
                  <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 dark:border-emerald-800/60 dark:bg-[#0E2018]">
                    <span className="font-urdu text-xs text-stone-700 dark:text-stone-300">
                      پرچے کا سال درج کریں:
                    </span>
                    <input
                      type="text"
                      value={newYearInput}
                      onChange={(e) => setNewYearInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveYear(item.id);
                        }
                      }}
                      placeholder="مثلاً 1445ھ یا 2024"
                      autoFocus
                      className="w-40 rounded-md border border-stone-300 bg-white px-2.5 py-1 font-urdu text-xs text-stone-900 dark:border-emerald-700 dark:bg-[#11241C] dark:text-stone-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveYear(item.id)}
                      className="rounded-md bg-emerald-900 px-3 py-1 font-urdu text-xs font-semibold text-white dark:bg-emerald-500 dark:text-emerald-950"
                    >
                      محفوظ کریں
                    </button>
                    <button
                      type="button"
                      onClick={() => setTaggingId(null)}
                      className="font-urdu text-xs text-stone-500 hover:text-stone-800 dark:text-stone-400"
                    >
                      منسوخ
                    </button>
                  </div>
                )}

                {/* Question Text */}
                <h3 className="font-urdu text-base font-bold leading-relaxed text-stone-900 dark:text-stone-100 sm:text-[17px]">
                  {item.questionUrdu}
                </h3>

                {item.questionArabic && (
                  <p className="font-arabic mt-2 rounded-lg bg-[#FAF9F6] px-3.5 py-2 text-lg leading-loose text-emerald-950 dark:bg-[#0D1E17] dark:text-emerald-200">
                    {item.questionArabic}
                  </p>
                )}

                {/* Action buttons */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-emerald-900/40">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      aria-expanded={expanded}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-urdu text-xs font-semibold text-stone-800 hover:border-emerald-700/50 dark:border-emerald-900/70 dark:bg-[#0E2018] dark:text-stone-200"
                    >
                      {expanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          <span>جواب چھپائیں</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          <span>جواب دیکھیں</span>
                        </>
                      )}
                    </button>

                    {expanded && (
                      <ReadAloudButton
                        audioKey={`kafiyah-eq-${item.id}`}
                        text={`${item.questionUrdu} ۔ جواب: ${item.answerSummaryUrdu}`}
                        lang="ur-PK"
                        label="سنیں"
                        playingKey={readAloud.playingKey}
                        loadingKey={readAloud.loadingKey}
                        onToggle={readAloud.onToggle}
                        size="sm"
                      />
                    )}
                  </div>

                  {lessonMeta && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(item.relatedLessonId)}
                      className="inline-flex items-center gap-1.5 font-urdu text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>متعلقہ سبق {lessonMeta.order} کھولیں</span>
                    </button>
                  )}
                </div>

                {/* Expanded Answer */}
                {expanded && (
                  <div className="mt-3 space-y-2 rounded-lg border-r-2 border-emerald-700 bg-emerald-50/40 px-4 py-3 font-urdu text-sm leading-loose text-stone-800 dark:border-emerald-500 dark:bg-emerald-950/30 dark:text-stone-200">
                    <p>
                      <span className="font-bold text-emerald-900 dark:text-emerald-300">جواب: </span>
                      {item.answerSummaryUrdu}
                    </p>
                    {item.tarkeebHintUrdu && (
                      <p className="rounded-md bg-white/75 px-3 py-2 text-xs text-stone-700 dark:bg-[#0E2018] dark:text-emerald-200">
                        <strong className="text-emerald-900 dark:text-emerald-300">نحوی ترکیب: </strong>
                        {item.tarkeebHintUrdu}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
