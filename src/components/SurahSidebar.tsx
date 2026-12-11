import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Surah } from '../types/quran';

interface SurahSidebarProps {
  surahs: Surah[];
  selectedSurahId: number;
  onSelectSurah: (surahId: number) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const SurahSidebar: React.FC<SurahSidebarProps> = ({
  surahs,
  selectedSurahId,
  onSelectSurah,
  isOpenMobile,
  onCloseMobile,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.nameSimple.toLowerCase().includes(q) ||
        s.translatedName.toLowerCase().includes(q) ||
        s.nameArabic.includes(q) ||
        String(s.id) === q,
    );
  }, [surahs, query]);

  const listContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-stone-200/90 px-4 py-3.5 dark:border-emerald-900/60">
        <h2 className="text-sm font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          All 114 Surahs
        </h2>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close surah list"
          className="lg:hidden rounded-md p-1.5 text-stone-500 hover:bg-stone-200/60 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-emerald-900/40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3 border-b border-stone-200/70 dark:border-emerald-900/50">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Surah or number..."
            aria-label="Search Surah by name or number"
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="scholar-scroll flex-1 overflow-y-auto px-2 py-2">
        {filtered.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-stone-500 dark:text-stone-400">
            No Surahs match "{query}".
          </p>
        ) : (
          <ul className="space-y-0.5">
            {filtered.map((surah) => {
              const active = surah.id === selectedSurahId;
              return (
                <li key={surah.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSurah(surah.id);
                      onCloseMobile();
                    }}
                    className={`group flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-emerald-900 text-white dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'text-stone-700 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-emerald-900/35'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono-tabular text-xs w-6 text-right shrink-0 ${
                          active
                            ? 'text-emerald-200 dark:text-emerald-300'
                            : 'text-stone-400 dark:text-stone-500'
                        }`}
                      >
                        {surah.id}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{surah.nameSimple}</div>
                        <div
                          className={`truncate text-xs ${
                            active
                              ? 'text-emerald-100/80 dark:text-emerald-300/80'
                              : 'text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {surah.translatedName} · {surah.versesCount} ayahs
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-arabic text-base shrink-0 ${
                        active ? 'text-white dark:text-emerald-200' : 'text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      {surah.nameArabic}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop docked sidebar */}
      <aside className="no-print hidden lg:block w-72 shrink-0 border-r border-stone-200/90 bg-[#F4F2EC]/70 dark:border-emerald-900/60 dark:bg-[#0D1E17]">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{listContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-80 max-w-[85vw] bg-[#FAF9F6] shadow-xl dark:bg-[#0B1913]">
            {listContent}
          </aside>
        </div>
      )}
    </>
  );
};
