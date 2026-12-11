import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Eye, Trash2, Volume2 } from 'lucide-react';
import type { LanguageDisplayMode, ReviewCard, StudyStats } from '../types/quran';

interface ReviewViewProps {
  cards: ReviewCard[];
  stats: StudyStats;
  languageMode: LanguageDisplayMode;
  onChangeLanguageMode: (mode: LanguageDisplayMode) => void;
  onGradeCard: (cardId: string, grade: 1 | 2 | 3 | 4) => void;
  onRemoveCard: (cardId: string) => void;
  onPlayWord: (audioPath: string | null, wordKey: string) => void;
  onJumpToLocation: (surahId: number, ayahNumber: number) => void;
}

export const ReviewView: React.FC<ReviewViewProps> = ({
  cards,
  stats,
  languageMode,
  onChangeLanguageMode,
  onGradeCard,
  onRemoveCard,
  onPlayWord,
  onJumpToLocation,
}) => {
  const [revealed, setRevealed] = useState(false);

  const now = Date.now();
  const dueCards = useMemo(
    () =>
      cards
        .filter((c) => c.nextReviewAt <= now)
        .sort((a, b) => a.nextReviewAt - b.nextReviewAt),
    [cards, now],
  );

  const activeCard = dueCards[0] || null;

  const handleGrade = (grade: 1 | 2 | 3 | 4) => {
    if (!activeCard) return;
    setRevealed(false);
    onGradeCard(activeCard.id, grade);
  };

  const parseLocation = (card: ReviewCard) => {
    if (card.surahId && card.verseNumber) {
      return { surahId: card.surahId, ayah: card.verseNumber };
    }
    const [s, a] = card.location.split(':').map(Number);
    return { surahId: s || 1, ayah: a || 1 };
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Study Metrics */}
      <div className="mb-8 flex flex-col gap-4 border-b border-stone-200/90 pb-6 dark:border-emerald-900/60 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span className="font-mono-tabular">{dueCards.length} due now</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{cards.length} total saved</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{stats.reviewedToday} reviewed today</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{stats.streakDays}-day streak</span>
          </div>
          <h1 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Spaced Review
          </h1>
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
              onClick={() => onChangeLanguageMode(opt.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                languageMode === opt.id
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Flashcard Stage */}
      {activeCard ? (
        <div className="mb-12 rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-10 dark:border-emerald-900/60 dark:bg-[#11241C]">
          <div className="mb-6 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span className="font-mono-tabular">Location {activeCard.location}</span>
            <button
              type="button"
              onClick={() => {
                const { surahId, ayah } = parseLocation(activeCard);
                onJumpToLocation(surahId, ayah);
              }}
              className="inline-flex items-center gap-1 text-emerald-800 hover:underline dark:text-emerald-300"
            >
              <span>View in Surah</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="py-4 text-center">
            <div className="font-arabic text-5xl sm:text-6xl text-stone-950 dark:text-stone-50">
              {activeCard.arabic}
            </div>
            <div className="mt-4 flex items-center justify-center">
              <button
                type="button"
                onClick={() => onPlayWord(activeCard.audioUrl, `review-${activeCard.id}`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:text-stone-200 dark:hover:bg-[#162E24]"
              >
                <Volume2 className="h-4 w-4" />
                <span>Play Audio</span>
              </button>
            </div>
          </div>

          {!revealed ? (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
              >
                <Eye className="h-4 w-4" />
                <span>Show English &amp; Urdu Meaning</span>
              </button>
            </div>
          ) : (
            <div className="mt-8 border-t border-stone-200/80 pt-6 text-center dark:border-emerald-900/50">
              <p className="font-mono text-xs text-stone-500 dark:text-stone-400">
                {activeCard.transliteration}
              </p>

              <div className="mt-3 space-y-2">
                {languageMode !== 'urdu' && (
                  <p className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                    {activeCard.english}
                  </p>
                )}
                {languageMode !== 'english' && (
                  <p dir="rtl" className="font-urdu text-2xl font-medium text-emerald-900 dark:text-emerald-300">
                    {activeCard.urdu}
                  </p>
                )}
              </div>

              {/* SM-2 Rating Buttons */}
              <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => handleGrade(1)}
                  className="rounded-xl border border-red-200 bg-red-50/70 px-3 py-2.5 text-xs font-semibold text-red-800 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
                >
                  Again · 1m
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade(2)}
                  className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300"
                >
                  Hard · 1d
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade(3)}
                  className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                >
                  Good · {activeCard.repetitions >= 2 ? '6d' : '1d'}
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade(4)}
                  className="rounded-xl bg-emerald-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
                >
                  Easy · {activeCard.repetitions >= 1 ? '4d+' : '3d'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mb-12 rounded-2xl border border-stone-200/90 bg-white p-8 text-center dark:border-emerald-900/60 dark:bg-[#11241C]">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700 dark:text-emerald-400" />
          <h2 className="font-display mt-3 text-2xl font-bold text-stone-900 dark:text-stone-100">
            All caught up for now
          </h2>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300">
            Add more words from any Surah in the Dictionary or from Common Quranic Words to grow your deck.
          </p>
        </div>
      )}

      {/* Saved Deck List */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-stone-900 dark:text-stone-100">
          Your Saved Vocabulary Deck ({cards.length})
        </h2>
        <div className="divide-y divide-stone-200/80 rounded-xl border border-stone-200/90 bg-white dark:divide-emerald-900/50 dark:border-emerald-900/60 dark:bg-[#11241C]">
          {cards.length === 0 ? (
            <p className="p-6 text-center text-sm text-stone-500 dark:text-stone-400">
              No saved words yet. Click any word in the Dictionary to add it.
            </p>
          ) : (
            cards.map((card) => {
              const isDue = card.nextReviewAt <= now;
              return (
                <div
                  key={card.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <button
                      type="button"
                      onClick={() => onPlayWord(card.audioUrl, `deck-${card.id}`)}
                      aria-label={`Play ${card.transliteration}`}
                      className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-50 dark:border-emerald-900/70 dark:text-stone-300"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <div>
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-arabic text-2xl text-stone-950 dark:text-stone-50">
                          {card.arabic}
                        </span>
                        <span className="font-mono text-xs text-stone-500 dark:text-stone-400">
                          {card.transliteration}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                        <span className="text-stone-700 dark:text-stone-200">{card.english}</span>
                        <span className="text-stone-300 dark:text-emerald-800" aria-hidden="true">
                          ·
                        </span>
                        <span dir="rtl" className="font-urdu text-sm text-emerald-900 dark:text-emerald-300">
                          {card.urdu}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                      {isDue ? 'Due now' : `In ${card.intervalDays}d`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveCard(card.id)}
                      aria-label="Remove from review deck"
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
