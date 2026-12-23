import React from 'react';
import { KafiyahView } from './KafiyahView';
import { MabadiUsulView } from './MabadiUsulView';
import { MuallimInshaView } from './MuallimInshaView';
import { MukhtasarQudooriView } from './MukhtasarQudooriView';
import { NafhatArabView } from './NafhatArabView';
import { SharahTahzeebView } from './SharahTahzeebView';
import { TahawiyyahView } from './TahawiyyahView';
import { UsulShashiView } from './UsulShashiView';
import type { ReviewCard } from '../types/quran';

export type SelectedBookId =
  | 'qudoori'
  | 'shashi'
  | 'kafiyah'
  | 'tahzeeb'
  | 'tahawiyyah'
  | 'nafhat'
  | 'muallim'
  | 'mabadi';

interface BooksHubViewProps {
  activeBook: SelectedBookId;
  onSelectBook: (book: SelectedBookId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  reviewCards: ReviewCard[];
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

export const BooksHubView: React.FC<BooksHubViewProps> = ({
  activeBook,
  onSelectBook,
  isDark,
  onToggleTheme,
  reviewCards,
  onAddWordToReview,
}) => {
  return (
    <div className="w-full">
      {/* Unified Dars-e-Nizami Book Switcher */}
      <div className="no-print sticky top-16 z-20 border-b border-stone-200/90 bg-[#FAF9F6]/95 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#0B1913]/95">
        <div className="mx-auto flex h-12 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="hidden sm:flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 whitespace-nowrap shrink-0">
            <span>Dars-e-Nizami Library</span>
            <span aria-hidden="true">·</span>
            <span className="font-urdu">درسی کتب</span>
          </div>

          <div
            role="tablist"
            aria-label="Select book"
            className="flex items-center gap-1 overflow-x-auto rounded-lg bg-stone-200/65 p-1 dark:bg-[#11241C]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeBook === 'qudoori'}
              onClick={() => onSelectBook('qudoori')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeBook === 'qudoori'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              <span>Mukhtasar al-Qudoori</span>
              <span className="hidden md:inline font-urdu text-[11px]">مختصر القدوری</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeBook === 'shashi'}
              onClick={() => onSelectBook('shashi')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeBook === 'shashi'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              <span>Usul al-Shashi</span>
              <span className="hidden md:inline font-urdu text-[11px]">أصول الشاشي</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeBook === 'kafiyah'}
              onClick={() => onSelectBook('kafiyah')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeBook === 'kafiyah'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              <span>Al-Kafiyah</span>
              <span className="hidden md:inline font-urdu text-[11px]">الكافية</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeBook === 'tahzeeb'}
              onClick={() => onSelectBook('tahzeeb')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeBook === 'tahzeeb'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              <span>Sharah Tahzeeb</span>
              <span className="hidden md:inline font-urdu text-[11px]">شرح التہذیب</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeBook === 'tahawiyyah'}
              onClick={() => onSelectBook('tahawiyyah')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeBook === 'tahawiyyah'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              <span>Al-Tahawiyyah</span>
              <span className="hidden md:inline font-urdu text-[11px]">الطحاوية</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeBook === 'nafhat'}
              onClick={() => onSelectBook('nafhat')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeBook === 'nafhat'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              <span>Nafhat al-Arab</span>
              <span className="hidden md:inline font-urdu text-[11px]">نفحة العرب</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeBook === 'muallim'}
              onClick={() => onSelectBook('muallim')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeBook === 'muallim'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              <span>Mu&apos;allim al-Insha 2</span>
              <span className="hidden md:inline font-urdu text-[11px]">معلم الانشاء ۲</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeBook === 'mabadi'}
              onClick={() => onSelectBook('mabadi')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeBook === 'mabadi'
                  ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
              }`}
            >
              <span>Mabadi al-Usul</span>
              <span className="hidden md:inline font-urdu text-[11px]">مبادئ الأصول</span>
            </button>
          </div>
        </div>
      </div>

      {activeBook === 'qudoori' ? (
        <MukhtasarQudooriView
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          reviewCards={reviewCards}
          onAddWordToReview={onAddWordToReview}
        />
      ) : activeBook === 'shashi' ? (
        <UsulShashiView
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          reviewCards={reviewCards}
          onAddWordToReview={onAddWordToReview}
        />
      ) : activeBook === 'kafiyah' ? (
        <KafiyahView
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          reviewCards={reviewCards}
          onAddWordToReview={onAddWordToReview}
        />
      ) : activeBook === 'tahzeeb' ? (
        <SharahTahzeebView
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          reviewCards={reviewCards}
          onAddWordToReview={onAddWordToReview}
        />
      ) : activeBook === 'tahawiyyah' ? (
        <TahawiyyahView
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          reviewCards={reviewCards}
          onAddWordToReview={onAddWordToReview}
        />
      ) : activeBook === 'nafhat' ? (
        <NafhatArabView
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          reviewCards={reviewCards}
          onAddWordToReview={onAddWordToReview}
        />
      ) : activeBook === 'muallim' ? (
        <MuallimInshaView
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          reviewCards={reviewCards}
          onAddWordToReview={onAddWordToReview}
        />
      ) : (
        <MabadiUsulView
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          reviewCards={reviewCards}
          onAddWordToReview={onAddWordToReview}
        />
      )}
    </div>
  );
};
