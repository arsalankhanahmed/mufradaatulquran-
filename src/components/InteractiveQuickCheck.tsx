import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

export interface QuickCheckQuestion {
  promptUrdu: string;
  optionsUrdu: string[];
  correctIndex: number;
  explanationUrdu: string;
}

interface InteractiveQuickCheckProps {
  storageKey: string;
  itemId: string;
  totalItems: number;
  itemLabelUrdu: string;
  flashcardQuestionUrdu: string;
  flashcardAnswerUrdu: string;
  questions: QuickCheckQuestion[];
  accent?: 'emerald' | 'teal' | 'amber';
}

function readCompletedSet(storageKey: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const InteractiveQuickCheck: React.FC<InteractiveQuickCheckProps> = ({
  storageKey,
  itemId,
  totalItems,
  itemLabelUrdu,
  flashcardQuestionUrdu,
  flashcardAnswerUrdu,
  questions,
}) => {
  const [completedIds, setCompletedIds] = useState<string[]>(() => readCompletedSet(storageKey));
  const [showFlashcard, setShowFlashcard] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setCompletedIds(readCompletedSet(storageKey));
  }, [storageKey]);

  useEffect(() => {
    setShowFlashcard(false);
    setSelectedAnswers({});
  }, [itemId]);

  const isCompleted = completedIds.includes(itemId);
  const progressPct = useMemo(
    () => (totalItems > 0 ? Math.min(100, Math.round((completedIds.length / totalItems) * 100)) : 0),
    [completedIds.length, totalItems],
  );

  const toggleCompleted = () => {
    setCompletedIds((prev) => {
      const next = prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const correctCount = questions.reduce(
    (acc, q, idx) => (selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc),
    0,
  );
  const answeredAll =
    questions.length > 0 && questions.every((_, idx) => selectedAnswers[idx] !== undefined);

  return (
    <section
      className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.06] via-[var(--bg-surface)] to-sky-500/[0.04] p-5 sm:p-6 space-y-4"
      dir="rtl"
    >
      {/* Header + Progress Bar + Mark Understood */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="inline-flex items-center gap-2 font-urdu text-lg font-bold text-emerald-800 dark:text-emerald-200">
            <Sparkles className="h-4 w-4" />
            خود کو آزمائیں — آسان دہرائی
          </h3>
          <p className="font-urdu text-xs sm:text-sm text-[var(--text-muted)]">
            آپ کی پیش رفت: {completedIds.length} / {totalItems} {itemLabelUrdu} ({progressPct}%)
          </p>
        </div>

        <button
          type="button"
          onClick={toggleCompleted}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-urdu text-xs sm:text-sm font-semibold transition-all ${
            isCompleted
              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
              : 'border-emerald-500/40 bg-[var(--bg-main)] text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/10'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {isCompleted ? 'سمجھ لیا ✓' : 'میں نے یہ سبق سمجھ لیا'}
        </button>
      </div>

      {/* Slim Progress Track */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-500/15">
        <div
          className="h-full rounded-full bg-emerald-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Active Recall Flashcard */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-urdu text-xs font-bold text-sky-700 dark:text-sky-300">
            <Lightbulb className="h-4 w-4" />
            پہلے سوچیں، پھر جواب کھولیں
          </span>
          <button
            type="button"
            onClick={() => setShowFlashcard((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 font-urdu text-xs font-semibold text-sky-800 dark:text-sky-200 hover:bg-sky-500/20"
          >
            {showFlashcard ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showFlashcard ? 'جواب چھپائیں' : 'آسان جواب دکھائیں'}
          </button>
        </div>

        <p className="font-urdu text-sm sm:text-base font-semibold leading-8 text-[var(--text-main)]">
          {flashcardQuestionUrdu}
        </p>

        {showFlashcard && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 font-urdu text-sm sm:text-base leading-8 text-[var(--text-main)]">
            {flashcardAnswerUrdu}
          </div>
        )}
      </div>

      {/* Quick MCQ Self-Check */}
      {questions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-urdu text-xs sm:text-sm font-bold text-[var(--text-main)]">
              <HelpCircle className="h-4 w-4 text-emerald-600" />
              چھوٹا کوئز ({questions.length} سوال)
            </span>
            {Object.keys(selectedAnswers).length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedAnswers({})}
                className="inline-flex items-center gap-1 font-urdu text-xs text-[var(--text-muted)] hover:text-[var(--text-main)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                دوبارہ کوشش
              </button>
            )}
          </div>

          {questions.map((q, qIdx) => {
            const chosen = selectedAnswers[qIdx];
            const isAnswered = chosen !== undefined;
            const isRight = chosen === q.correctIndex;
            return (
              <div
                key={qIdx}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4 space-y-2.5"
              >
                <p className="font-urdu text-sm sm:text-base font-semibold leading-8 text-[var(--text-main)]">
                  {qIdx + 1}. {q.promptUrdu}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.optionsUrdu.map((opt, oIdx) => {
                    const isPicked = chosen === oIdx;
                    const isCorrectOpt = oIdx === q.correctIndex;
                    let cls =
                      'border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-emerald-500/45';
                    if (isAnswered) {
                      if (isCorrectOpt) {
                        cls =
                          'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-semibold';
                      } else if (isPicked && !isCorrectOpt) {
                        cls = 'border-rose-400 bg-rose-500/10 text-rose-700 dark:text-rose-300';
                      } else {
                        cls = 'border-[var(--border-color)] bg-[var(--bg-surface)] opacity-70 text-[var(--text-muted)]';
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                        }
                        className={`rounded-xl border px-3 py-2 text-right font-urdu text-sm leading-7 transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    className={`rounded-xl border px-3 py-2 font-urdu text-xs sm:text-sm leading-7 ${
                      isRight
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <span className="font-bold">
                      {isRight ? 'شاباش! بالکل درست۔ ' : 'کوئی بات نہیں، اصل بات سمجھ لیں: '}
                    </span>
                    {q.explanationUrdu}
                  </div>
                )}
              </div>
            );
          })}

          {answeredAll && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-center font-urdu text-sm font-semibold text-emerald-800 dark:text-emerald-200">
              آپ نے {questions.length} میں سے {correctCount} درست جواب دیے!{' '}
              {correctCount === questions.length
                ? 'ماشاءاللہ! سبق اچھی طرح سمجھ آ گیا۔'
                : 'اوپر دی گئی آسان وضاحت ایک بار پڑھ کر آگے بڑھیں۔'}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
