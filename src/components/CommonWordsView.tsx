import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Download, Plus, Printer, Search, Volume2 } from 'lucide-react';
import { COMMON_QURAN_WORDS } from '../data/commonWords';
import type { CommonWordEntry, LanguageDisplayMode, ReviewCard } from '../types/quran';

interface CommonWordsViewProps {
  languageMode: LanguageDisplayMode;
  onChangeLanguageMode: (mode: LanguageDisplayMode) => void;
  onPlayWord: (audioPath: string | null, wordKey: string) => void;
  playingWordKey: string | null;
  reviewCards: ReviewCard[];
  onAddCommonToReview: (entry: CommonWordEntry) => void;
  onJumpToLocation: (surahId: number, ayahNumber: number) => void;
}

const CATEGORIES: ('All' | CommonWordEntry['category'])[] = [
  'All',
  'Attributes of Allah',
  'Pronouns & Particles',
  'Faith & Worship',
  'Creation & Cosmos',
  'Guidance & Deeds',
];

export const CommonWordsView: React.FC<CommonWordsViewProps> = ({
  languageMode,
  onChangeLanguageMode,
  onPlayWord,
  playingWordKey,
  reviewCards,
  onAddCommonToReview,
  onJumpToLocation,
}) => {
  const [category, setCategory] = useState<'All' | CommonWordEntry['category']>('All');
  const [search, setSearch] = useState('');

  const reviewIds = useMemo(() => new Set(reviewCards.map((c) => c.id)), [reviewCards]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMMON_QURAN_WORDS.filter((w) => {
      if (category !== 'All' && w.category !== category) return false;
      if (!q) return true;
      return (
        w.arabic.includes(q) ||
        w.transliteration.toLowerCase().includes(q) ||
        w.english.toLowerCase().includes(q) ||
        w.urdu.includes(q) ||
        w.root.includes(q)
      );
    });
  }, [category, search]);

  const totalOccurrences = useMemo(
    () => filtered.reduce((acc, w) => acc + w.frequency, 0),
    [filtered],
  );

  const handleExportCsv = () => {
    const rows = [
      ['Arabic', 'Root', 'Transliteration', 'Occurrences', 'English', 'Urdu', 'Category'].join(','),
      ...filtered.map((w) =>
        [
          `"${w.arabic}"`,
          `"${w.root}"`,
          `"${w.transliteration}"`,
          String(w.frequency),
          `"${w.english.replace(/"/g, '""')}"`,
          `"${w.urdu.replace(/"/g, '""')}"`,
          `"${w.category}"`,
        ].join(','),
      ),
    ];
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mufradaat-common-quran-words.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const parseLocation = (loc: string) => {
    const [s, a] = loc.split(':').map(Number);
    return { surahId: s || 1, ayah: a || 1 };
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 border-b border-stone-200/90 pb-6 dark:border-emerald-900/60 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            High-Frequency Vocabulary · {filtered.length} words ·{' '}
            <span className="font-mono-tabular">{totalOccurrences.toLocaleString()}</span> occurrences
          </p>
          <h1 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Common Quranic Words
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
            Master the highest-frequency vocabulary in the Quran with root letters, audio recitation,
            and side-by-side English and Urdu meanings.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-stone-100 p-0.5 dark:bg-[#11241C]">
            {(
              [
                { id: 'both', label: 'En + Ur' },
                { id: 'urdu', label: 'Urdu' },
                { id: 'english', label: 'English' },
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

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="no-print mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200/70 dark:bg-[#11241C] dark:text-stone-300 dark:hover:bg-[#162E24]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter Arabic, root, English, Urdu..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100"
          />
        </div>
      </div>

      {/* Vocabulary Table */}
      <div className="overflow-x-auto rounded-xl border border-stone-200/90 bg-white dark:border-emerald-900/60 dark:bg-[#11241C]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-stone-200/90 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/60 dark:bg-[#0D1E17] dark:text-stone-300">
              <th className="px-4 py-3">Word</th>
              <th className="px-4 py-3">Root</th>
              <th className="px-4 py-3 text-right">Count</th>
              {languageMode !== 'urdu' && <th className="px-4 py-3">English Meaning</th>}
              {languageMode !== 'english' && <th className="px-4 py-3 text-right">اردو معنی</th>}
              <th className="no-print px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
            {filtered.map((entry) => {
              const isPlaying = playingWordKey === entry.id;
              const isInReview = reviewIds.has(entry.id) || reviewIds.has(entry.sampleLocation);
              const { surahId, ayah } = parseLocation(entry.sampleLocation);

              return (
                <tr
                  key={entry.id}
                  className="transition-colors hover:bg-stone-50/80 dark:hover:bg-[#162E24]/70"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onPlayWord(entry.audioPath, entry.id)}
                        aria-label={`Play pronunciation for ${entry.transliteration}`}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          isPlaying
                            ? 'border-emerald-700 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                            : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-emerald-700/50 dark:border-emerald-900/70 dark:bg-[#0B1913] dark:text-stone-200'
                        }`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <div>
                        <div className="font-arabic text-2xl text-stone-950 dark:text-stone-50">
                          {entry.arabic}
                        </div>
                        <div className="font-mono text-xs text-stone-500 dark:text-stone-400">
                          {entry.transliteration}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <span className="font-arabic text-lg text-stone-700 dark:text-stone-300">
                      {entry.root}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono-tabular text-xs font-medium text-stone-600 dark:text-stone-300">
                    {entry.frequency.toLocaleString()}×
                  </td>

                  {languageMode !== 'urdu' && (
                    <td className="px-4 py-3.5 text-sm font-medium text-stone-800 dark:text-stone-200">
                      {entry.english}
                    </td>
                  )}

                  {languageMode !== 'english' && (
                    <td dir="rtl" className="px-4 py-3.5 text-right font-urdu text-base text-emerald-900 dark:text-emerald-300">
                      {entry.urdu}
                    </td>
                  )}

                  <td className="no-print px-4 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToLocation(surahId, ayah)}
                        title={`View example in Surah ${surahId}, Ayah ${ayah}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-emerald-900/70 dark:text-stone-200 dark:hover:bg-emerald-900/40 whitespace-nowrap shrink-0"
                      >
                        <span className="font-mono-tabular">{surahId}:{ayah}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={isInReview}
                        onClick={() => onAddCommonToReview(entry)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:bg-stone-200 disabled:text-stone-500 dark:bg-emerald-500 dark:text-emerald-950 dark:disabled:bg-emerald-900/50 dark:disabled:text-emerald-400 whitespace-nowrap shrink-0"
                      >
                        {isInReview ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>Review</span>
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
