import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { COMMON_QURAN_WORDS } from '../data/commonWords';
import type { PaginatedVerses, QuranWord, Surah } from '../types/quran';

interface QuizItem {
  id: string;
  arabic: string;
  transliteration: string;
  english: string;
  urdu: string;
  audioUrl: string | null;
  location: string;
}

interface QuizViewProps {
  currentSurah: Surah | undefined;
  versesData: PaginatedVerses | null;
  onPlayWord: (audioPath: string | null, wordKey: string) => void;
  onAddWordToReview: (item: {
    id: string;
    arabic: string;
    transliteration: string;
    english: string;
    urdu: string;
    location: string;
    audioUrl: string | null;
  }) => void;
}

type QuizSource = 'common' | 'surah';
type QuizAnswerLanguage = 'both' | 'urdu' | 'english';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const QuizView: React.FC<QuizViewProps> = ({
  currentSurah,
  versesData,
  onPlayWord,
  onAddWordToReview,
}) => {
  const [source, setSource] = useState<QuizSource>('common');
  const [answerLang, setAnswerLang] = useState<QuizAnswerLanguage>('both');
  const [sessionSeed, setSessionSeed] = useState(1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [missedItems, setMissedItems] = useState<QuizItem[]>([]);

  const pool = useMemo<QuizItem[]>(() => {
    if (source === 'surah' && versesData) {
      const seen = new Set<string>();
      const items: QuizItem[] = [];
      for (const verse of versesData.verses) {
        for (const w of verse.words) {
          if (
            w.charType === 'word' &&
            w.englishTranslation &&
            w.urduTranslation &&
            !seen.has(w.textUthmani)
          ) {
            seen.add(w.textUthmani);
            items.push({
              id: w.location,
              arabic: w.textUthmani,
              transliteration: w.transliteration,
              english: w.englishTranslation,
              urdu: w.urduTranslation,
              audioUrl: w.audioUrl,
              location: w.location,
            });
          }
        }
      }
      if (items.length >= 4) return items;
    }

    return COMMON_QURAN_WORDS.map((w) => ({
      id: w.id,
      arabic: w.arabic,
      transliteration: w.transliteration,
      english: w.english,
      urdu: w.urdu,
      audioUrl: w.audioPath,
      location: w.sampleLocation,
    }));
  }, [source, versesData]);

  const questions = useMemo(() => {
    // sessionSeed forces fresh shuffle when user restarts
    void sessionSeed;
    const picked = shuffleArray(pool).slice(0, Math.min(10, pool.length));
    return picked.map((target) => {
      const distractors = shuffleArray(
        pool.filter((p) => p.id !== target.id && p.english !== target.english),
      ).slice(0, 3);
      const choices = shuffleArray([target, ...distractors]);
      return { target, choices };
    });
  }, [pool, sessionSeed]);

  const isFinished = questionIndex >= questions.length;
  const currentQ = !isFinished ? questions[questionIndex] : null;

  const handleRestart = (nextSource = source) => {
    setSource(nextSource);
    setQuestionIndex(0);
    setSelectedChoiceId(null);
    setScore(0);
    setMissedItems([]);
    setSessionSeed((s) => s + 1);
  };

  const handleSelectOption = (choiceId: string) => {
    if (!currentQ || selectedChoiceId !== null) return;
    setSelectedChoiceId(choiceId);
    if (choiceId === currentQ.target.id) {
      setScore((s) => s + 1);
    } else {
      setMissedItems((prev) => [...prev, currentQ.target]);
    }
  };

  const handleNext = () => {
    setSelectedChoiceId(null);
    setQuestionIndex((i) => i + 1);
  };

  const surahHasWords = useMemo(() => {
    if (!versesData) return false;
    const count = versesData.verses.reduce(
      (acc, v) => acc + v.words.filter((w: QuranWord) => w.charType === 'word').length,
      0,
    );
    return count >= 6;
  }, [versesData]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Mode Controls */}
      <div className="mb-8 border-b border-stone-200/90 pb-6 dark:border-emerald-900/60">
        <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
          Vocabulary Quiz
        </h1>
        <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300">
          Test your recognition of Quranic Arabic words in English and Urdu.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-lg bg-stone-100 p-0.5 dark:bg-[#11241C]">
            <button
              type="button"
              onClick={() => handleRestart('common')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                source === 'common'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
              }`}
            >
              Common Words
            </button>
            <button
              type="button"
              disabled={!surahHasWords}
              onClick={() => handleRestart('surah')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 ${
                source === 'surah'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
              }`}
            >
              {currentSurah ? `Surah ${currentSurah.nameSimple}` : 'Current Surah'}
            </button>
          </div>

          <div className="inline-flex items-center rounded-lg bg-stone-100 p-0.5 dark:bg-[#11241C]">
            {(
              [
                { id: 'both', label: 'English + Urdu' },
                { id: 'urdu', label: 'Urdu Only' },
                { id: 'english', label: 'English Only' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAnswerLang(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  answerLang === opt.id
                    ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Question */}
      {!isFinished && currentQ && (
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-8 dark:border-emerald-900/60 dark:bg-[#11241C]">
          <div className="mb-6 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span className="font-mono-tabular">
              Question {questionIndex + 1} of {questions.length}
            </span>
            <span className="font-mono-tabular">
              Score: {score} / {questionIndex + (selectedChoiceId ? 1 : 0)}
            </span>
          </div>

          {/* Prompt Arabic Word */}
          <div className="mb-8 text-center">
            <div className="font-arabic text-5xl sm:text-6xl text-stone-950 dark:text-stone-50">
              {currentQ.target.arabic}
            </div>
            <div className="mt-2 font-mono text-sm text-stone-500 dark:text-stone-400">
              {currentQ.target.transliteration}
            </div>
            <button
              type="button"
              onClick={() => onPlayWord(currentQ.target.audioUrl, `quiz-${currentQ.target.id}`)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:text-stone-200 dark:hover:bg-[#162E24]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Listen</span>
            </button>
          </div>

          {/* Choices */}
          <div className="grid gap-3 sm:grid-cols-2">
            {currentQ.choices.map((choice) => {
              const isSelected = selectedChoiceId === choice.id;
              const isCorrect = choice.id === currentQ.target.id;
              const revealed = selectedChoiceId !== null;

              let styleClass =
                'border-stone-200 bg-white hover:border-emerald-700/60 hover:bg-stone-50 dark:border-emerald-900/60 dark:bg-[#0D1E17] dark:hover:border-emerald-500/60';
              if (revealed) {
                if (isCorrect) {
                  styleClass =
                    'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-100';
                } else if (isSelected) {
                  styleClass =
                    'border-red-600 bg-red-50 text-red-950 dark:border-red-500 dark:bg-red-950/30 dark:text-red-200';
                } else {
                  styleClass =
                    'border-stone-200/60 bg-stone-50/60 opacity-60 dark:border-emerald-900/40 dark:bg-[#0D1E17]/60';
                }
              }

              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleSelectOption(choice.id)}
                  className={`flex flex-col items-start justify-between rounded-xl border p-4 text-left transition-colors ${styleClass}`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <div className="space-y-1.5 w-full">
                      {answerLang !== 'urdu' && (
                        <div className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {choice.english}
                        </div>
                      )}
                      {answerLang !== 'english' && (
                        <div
                          dir="rtl"
                          className="font-urdu text-base font-medium text-emerald-900 dark:text-emerald-300"
                        >
                          {choice.urdu}
                        </div>
                      )}
                    </div>

                    {revealed && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    )}
                    {revealed && isSelected && !isCorrect && (
                      <XCircle className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                    )}
                  </div>

                  {revealed && isCorrect && (
                    <span className="mt-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                      Correct answer
                    </span>
                  )}
                  {revealed && isSelected && !isCorrect && (
                    <span className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">
                      Incorrect
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedChoiceId !== null && (
            <div className="mt-6 flex items-center justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="rounded-lg bg-emerald-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
              >
                {questionIndex + 1 >= questions.length ? 'View Results' : 'Next Question'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Summary Screen */}
      {isFinished && (
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-8 dark:border-emerald-900/60 dark:bg-[#11241C]">
          <div className="text-center">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Session Complete
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-stone-900 dark:text-stone-100">
              You scored <span className="font-mono-tabular">{score}</span> out of{' '}
              <span className="font-mono-tabular">{questions.length}</span>
            </h2>
            <button
              type="button"
              onClick={() => handleRestart()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Another Round</span>
            </button>
          </div>

          {missedItems.length > 0 && (
            <div className="mt-8 border-t border-stone-200/80 pt-6 dark:border-emerald-900/50">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                Words to Review ({missedItems.length})
              </h3>
              <ul className="mt-3 divide-y divide-stone-100 dark:divide-emerald-900/40">
                {missedItems.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-4">
                      <span className="font-arabic text-2xl text-stone-950 dark:text-stone-50">
                        {item.arabic}
                      </span>
                      <div>
                        <div className="text-sm font-medium text-stone-800 dark:text-stone-200">
                          {item.english}
                        </div>
                        <div dir="rtl" className="font-urdu text-sm text-emerald-900 dark:text-emerald-300">
                          {item.urdu}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddWordToReview(item)}
                      className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:text-stone-200 dark:hover:bg-[#162E24]"
                    >
                      Queue in Review
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
