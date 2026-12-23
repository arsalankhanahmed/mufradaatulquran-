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
  NAFHAT_EXAM_CATEGORIES,
  NAFHAT_EXAM_QUESTIONS,
  type NafhatExamQuestion,
} from '../data/nafhatArabExamQuestions';
import { NAFHAT_ARAB_LESSONS } from '../data/nafhatArabCurriculum';
import { ReadAloudButton } from './ReadAloudControls';
import type { ReadAloudLang } from '../hooks/useReadAloud';

interface NafhatArabExamPanelProps {
  currentLessonId: string;
  onlyCurrentLessonDefault?: boolean;
  customQuestions: NafhatExamQuestion[];
  customYearsMap: Record<string, string[]>;
  onAddCustomQuestion: (q: NafhatExamQuestion) => void;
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

export const NafhatArabExamPanel: React.FC<NafhatArabExamPanelProps> = ({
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
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(['neq-01']));
  const [taggingId, setTaggingId] = useState<string | null>(null);
  const [newYearInput, setNewYearInput] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [formQuestion, setFormQuestion] = useState('');
  const [formAnswer, setFormAnswer] = useState('');
  const [formYear, setFormYear] = useState('');
  const [formCategory, setFormCategory] = useState<string>(NAFHAT_EXAM_CATEGORIES[0]);
  const [formLessonId, setFormLessonId] = useState<string>(currentLessonId);
  const [formError, setFormError] = useState('');

  const lessonTitleMap = useMemo(() => {
    const map = new Map<string, { order: string; titleUrdu: string }>();
    for (const l of NAFHAT_ARAB_LESSONS) {
      map.set(l.id, { order: l.order, titleUrdu: l.titleUrdu });
    }
    return map;
  }, []);

  const allQuestions = useMemo(() => {
    const merged: (NafhatExamQuestion & { isCustom?: boolean; combinedYears: string[] })[] = [];
    for (const q of customQuestions) {
      const extra = customYearsMap[q.id] || [];
      merged.push({
        ...q,
        isCustom: true,
        combinedYears: Array.from(new Set([...q.years, ...extra])),
      });
    }
    for (const q of NAFHAT_EXAM_QUESTIONS) {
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
    const created: NafhatExamQuestion = {
      id: `ncustom-${Date.now()}`,
      relatedLessonId: formLessonId || currentLessonId,
      categoryUrdu: formCategory,
      questionUrdu: formQuestion.trim(),
      answerSummaryUrdu: formAnswer.trim(),
      sourceType: years.length > 0 ? 'verified-year' : 'high-frequency',
      years,
      paperNoteUrdu: 'صارف کا شامل کردہ امتحانی سوال',
    };
    onAddCustomQuestion(created);
    setExpandedIds((prev) => new Set(prev).add(created.id));
    setFormQuestion('');
    setFormAnswer('');
    setFormYear('');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-emerald-500/25 bg-[var(--bg-surface)] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 text-right flex-1 min-w-[240px]" dir="rtl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <FileText className="h-4 w-4" />
              </span>
              <h2 className="font-urdu text-2xl sm:text-3xl font-bold text-[var(--text-main)] leading-relaxed">
                امتحانی سوالات — نفحۃ العرب
              </h2>
            </div>
            <p className="font-urdu text-sm sm:text-base text-[var(--text-muted)] leading-8">
              تمام {NAFHAT_ARAB_LESSONS.length} اسباق، خطبات، مکتوبات، امثال اور منتخب اشعار کے اہم امتحانی سوالات اور آسان اردو جوابات۔ وفاق المدارس کے 1444ھ–1446ھ کے مصدقہ متنی پرچے براہِ راست دستیاب نہ ہونے کے باعث ہم نے کوئی فرضی سال خود نہیں لگائے — آپ ’’+ سال‘‘ بٹن سے اپنے پرچوں کے اصل ہجری سال (جیسے 1444ھ، 1445ھ، 1446ھ) خود شامل کر سکتے ہیں۔
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-3.5 py-2 text-xs font-medium text-[var(--text-main)] hover:border-emerald-500/40"
          >
            <X className="h-3.5 w-3.5" />
            <span className="font-urdu text-sm">سبق پر واپس</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-color)] pt-4" dir="rtl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 font-urdu">
              کل سوالات: {allQuestions.length}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 font-urdu">
              <Calendar className="h-3.5 w-3.5" />
              سال ٹیگ شدہ: {totalWithYears}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="font-urdu text-sm">نیا سوال / سال شامل کریں</span>
          </button>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleSubmitNewQuestion}
          className="rounded-3xl border border-emerald-500/30 bg-[var(--bg-surface)] p-5 space-y-3"
          dir="rtl"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-urdu text-lg font-bold text-[var(--text-main)]">نیا امتحانی سوال شامل کریں</h3>
            <button type="button" onClick={() => setShowAddForm(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
              <X className="h-4 w-4" />
            </button>
          </div>
          {formError && <p className="font-urdu text-sm text-red-500">{formError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="font-urdu text-sm text-[var(--text-muted)]">متعلقہ سبق</span>
              <select
                value={formLessonId}
                onChange={(e) => setFormLessonId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-3 py-2 font-urdu text-sm text-[var(--text-main)]"
              >
                {NAFHAT_ARAB_LESSONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.order}. {l.titleUrdu}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="font-urdu text-sm text-[var(--text-muted)]">باب / درجہ بندی</span>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-3 py-2 font-urdu text-sm text-[var(--text-main)]"
              >
                {NAFHAT_EXAM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="space-y-1 block">
            <span className="font-urdu text-sm text-[var(--text-muted)]">سوال</span>
            <textarea
              rows={2}
              value={formQuestion}
              onChange={(e) => setFormQuestion(e.target.value)}
              placeholder="امتحانی سوال تحریر کریں..."
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-3 py-2 font-urdu text-sm text-[var(--text-main)]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="font-urdu text-sm text-[var(--text-muted)]">آسان اردو جواب</span>
            <textarea
              rows={3}
              value={formAnswer}
              onChange={(e) => setFormAnswer(e.target.value)}
              placeholder="امتحان کے لیے تیار مختصر و جامع جواب..."
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-3 py-2 font-urdu text-sm text-[var(--text-main)]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="font-urdu text-sm text-[var(--text-muted)]">امتحانی سال (اختیاری — مثلاً 1445ھ 1446ھ)</span>
            <input
              type="text"
              value={formYear}
              onChange={(e) => setFormYear(e.target.value)}
              placeholder="1445ھ, 1446ھ"
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] px-3 py-2 font-urdu text-sm text-[var(--text-main)]"
            />
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2 font-urdu text-sm font-semibold text-white hover:bg-emerald-700"
            >
              محفوظ کریں
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 space-y-3" dir="rtl">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="سوال، شعر، مثال یا سال تلاش کریں..."
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] pr-9 pl-3 py-2 font-urdu text-sm text-[var(--text-main)]"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyCurrentLesson((v) => !v)}
            className={`rounded-xl px-3 py-2 font-urdu text-sm border transition-colors ${
              onlyCurrentLesson
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
            }`}
          >
            صرف موجودہ سبق
          </button>
          <button
            type="button"
            onClick={() => setOnlyWithYears((v) => !v)}
            className={`rounded-xl px-3 py-2 font-urdu text-sm border transition-colors ${
              onlyWithYears
                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold'
                : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
            }`}
          >
            سال ٹیگ شدہ
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-xl px-3 py-1 font-urdu text-xs border transition-colors ${
              categoryFilter === 'all'
                ? 'border-emerald-500 bg-emerald-600 text-white'
                : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
            }`}
          >
            سب ابواب
          </button>
          {NAFHAT_EXAM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3 py-1 font-urdu text-xs border transition-colors ${
                categoryFilter === cat
                  ? 'border-emerald-500 bg-emerald-600 text-white'
                  : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-muted)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filteredQuestions.map((item) => {
          const isExpanded = expandedIds.has(item.id);
          const lessonInfo = lessonTitleMap.get(item.relatedLessonId);
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:p-5 transition-colors hover:border-emerald-500/35"
              dir="rtl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] px-2.5 py-0.5 font-urdu text-xs text-[var(--text-muted)]">
                    {item.categoryUrdu}
                  </span>
                  {item.combinedYears.length > 0 ? (
                    item.combinedYears.map((year) => (
                      <span
                        key={year}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 font-urdu text-xs font-semibold text-amber-700 dark:text-amber-300"
                      >
                        <Calendar className="h-3 w-3" />
                        {year}
                        <button
                          type="button"
                          onClick={() => onRemoveYearTag(item.id, year)}
                          className="hover:text-red-500"
                          title="سال ہٹائیں"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))
                  ) : (
                    <span className="rounded-lg bg-emerald-500/10 px-2.5 py-0.5 font-urdu text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      اہم امتحانی سوال
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTaggingId((prev) => (prev === item.id ? null : item.id))}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)] px-2 py-1 font-urdu text-xs text-[var(--text-muted)] hover:border-amber-500/40"
                  >
                    <Plus className="h-3 w-3" />
                    سال
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomQuestion(item.id)}
                      className="rounded-lg border border-red-500/20 p-1 text-red-500 hover:bg-red-500/10"
                      title="سوال حذف کریں"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {taggingId === item.id && (
                <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-2.5">
                  <input
                    type="text"
                    value={newYearInput}
                    onChange={(e) => setNewYearInput(e.target.value)}
                    placeholder="مثلاً 1445ھ"
                    className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)] px-2.5 py-1 font-urdu text-xs text-[var(--text-main)]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveYear(item.id)}
                    className="rounded-lg bg-amber-600 px-3 py-1 font-urdu text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    شامل کریں
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => toggleExpand(item.id)}
                className="flex w-full items-start justify-between gap-3 text-right"
              >
                <div className="space-y-1.5 flex-1">
                  <p className="font-urdu text-base sm:text-lg font-semibold leading-8 text-[var(--text-main)]">
                    {item.questionUrdu}
                  </p>
                  {item.questionArabic && (
                    <p className="font-arabic text-xl sm:text-2xl leading-loose text-emerald-700 dark:text-emerald-300">
                      {item.questionArabic}
                    </p>
                  )}
                </div>
                <span className="mt-1 shrink-0 rounded-lg bg-[var(--bg-main)] p-1.5 text-[var(--text-muted)]">
                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </span>
              </button>

              {isExpanded && (
                <div className="mt-4 space-y-3 border-t border-[var(--border-color)] pt-3">
                  <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-urdu text-sm font-bold text-emerald-700 dark:text-emerald-300">
                        آسان امتحانی جواب:
                      </span>
                      <ReadAloudButton
                        audioKey={`neq-ans-${item.id}`}
                        text={item.answerSummaryUrdu}
                        lang="ur-PK"
                        label="سنیں"
                        playingKey={readAloud.playingKey}
                        loadingKey={readAloud.loadingKey}
                        onToggle={readAloud.onToggle}
                      />
                    </div>
                    <p className="font-urdu text-base leading-9 text-[var(--text-main)]">
                      {item.answerSummaryUrdu}
                    </p>
                    {item.tarkeebHintUrdu && (
                      <p className="font-urdu text-sm leading-7 text-sky-700 dark:text-sky-300 border-t border-emerald-500/15 pt-2">
                        ترکیبی اشارہ: {item.tarkeebHintUrdu}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    {item.paperNoteUrdu && (
                      <span className="font-urdu text-[var(--text-muted)]">{item.paperNoteUrdu}</span>
                    )}
                    {lessonInfo && (
                      <button
                        type="button"
                        onClick={() => onOpenLesson(item.relatedLessonId)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-urdu text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        سبق {lessonInfo.order}: {lessonInfo.titleUrdu}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredQuestions.length === 0 && (
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-8 text-center" dir="rtl">
            <p className="font-urdu text-base text-[var(--text-muted)]">
              اس فلٹر میں کوئی سوال نہیں ملا۔ تلاش یا فلٹر بدل کر دیکھیں۔
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
