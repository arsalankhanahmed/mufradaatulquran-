import React from 'react';
import type { AppView } from '../types/quran';
import { HidayahLogo } from './HidayahLogo';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  dueReviewCount: number;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'dictionary', label: 'Dictionary' },
  { id: 'afaal-asma', label: 'Afaal & Asma' },
  { id: 'common', label: 'Common Words' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'books', label: 'Books' },
];

export const TopBar: React.FC<TopBarProps> = ({ activeView, onNavigate, dueReviewCount }) => {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-stone-200/90 bg-[#FAF9F6]/95 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#0B1913]/95">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#/d/1/s1.0"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('dictionary');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-sm"
        >
          <HidayahLogo className="h-7 w-7 shrink-0" />
          <span>Hidayah</span>
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id ||
              (item.id === 'books' &&
                (activeView === 'qudoori' ||
                  activeView === 'mabadi' ||
                  activeView === 'shashi' ||
                  activeView === 'kafiyah' ||
                  activeView === 'tahzeeb' ||
                  activeView === 'tahawiyyah' ||
                  activeView === 'nafhat' ||
                  activeView === 'muallim'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-sm ${
                  isActive
                    ? 'text-emerald-900 dark:text-emerald-300'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-emerald-800 dark:bg-emerald-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('review')}
            className="rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            {dueReviewCount > 0 ? `Review (${dueReviewCount})` : 'Start Review'}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        className="flex md:hidden items-center justify-around border-t border-stone-200/70 dark:border-emerald-900/50 px-2 py-1.5"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeView === item.id ||
            (item.id === 'books' &&
              (activeView === 'qudoori' ||
                activeView === 'mabadi' ||
                activeView === 'shashi' ||
                activeView === 'kafiyah' ||
                activeView === 'tahzeeb' ||
                activeView === 'tahawiyyah' ||
                activeView === 'nafhat' ||
                activeView === 'muallim'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-emerald-900/10 text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-300'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
