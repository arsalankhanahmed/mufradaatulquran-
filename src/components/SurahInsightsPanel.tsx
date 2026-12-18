import React, { useState } from 'react';
import { BookMarked, ChevronDown, ChevronUp, Loader2, RefreshCw } from 'lucide-react';
import type { ReadAloudLang } from '../hooks/useReadAloud';
import type { LanguageDisplayMode, Surah, SurahInsights } from '../types/quran';
import { ReadAloudButton } from './ReadAloudControls';

interface SurahInsightsPanelProps {
  surah: Surah;
  languageMode: LanguageDisplayMode;
  isOpen: boolean;
  onToggleOpen: () => void;
  insights: SurahInsights | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  readAloud?: {
    playingKey: string | null;
    loadingKey: string | null;
    onToggle: (params: { key: string; text: string; lang: ReadAloudLang }) => void;
  };
}

type InsightsTab = 'all' | 'shan' | 'tashreeh' | 'khulasah';

export const SurahInsightsPanel: React.FC<SurahInsightsPanelProps> = ({
  surah,
  languageMode,
  isOpen,
  onToggleOpen,
  insights,
  loading,
  error,
  onRetry,
  readAloud,
}) => {
  const [activeTab, setActiveTab] = useState<InsightsTab>('all');

  return (
    <section className="mt-5" aria-label="Surah commentary and historical context">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        className="no-print flex w-full items-center justify-between gap-4 rounded-xl border border-stone-200/90 bg-white px-4 py-3 text-left transition-colors hover:border-emerald-700/50 dark:border-emerald-900/60 dark:bg-[#11241C] dark:hover:border-emerald-600/60"
      >
        <div className="flex items-center gap-3 min-w-0">
          <BookMarked className="h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-400" />
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
              Surah Dars &amp; Study Guide: Shan-e-Nuzul, Tashreeh &amp; Khulasah
            </span>
            <span dir="rtl" className="font-urdu text-sm text-emerald-900 dark:text-emerald-300">
              درسِ سورت: شانِ نزول، تشریح و مفہوم اور خلاصہ
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 dark:text-stone-400 shrink-0">
          <span>{isOpen ? 'Hide' : 'View'}</span>
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {isOpen && (
        <div className="mt-3 rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#11241C]">
          {/* Section Switcher */}
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-4 dark:border-emerald-900/50">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-stone-100 p-0.5 dark:bg-[#0B1913]">
              {(
                [
                  { id: 'all', label: 'All Sections' },
                  { id: 'shan', label: 'Shan-e-Nuzul · شانِ نزول' },
                  { id: 'tashreeh', label: 'Tashreeh & Mafhoom · تشریح' },
                  { id: 'khulasah', label: 'Khulasah · خلاصہ' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="text-xs text-stone-500 dark:text-stone-400">
              Surah {surah.id}: {surah.nameSimple}
            </span>
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-3 py-10 text-sm text-stone-600 dark:text-stone-300">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-800 dark:text-emerald-400" />
              <span>Loading Shan-e-Nuzul, Tashreeh &amp; Khulasah...</span>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 text-center dark:border-red-900/50 dark:bg-red-950/20">
              <p className="text-xs font-medium text-red-800 dark:text-red-300">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {!loading && !error && insights && (
            <div className="space-y-6">
              {/* Key Themes */}
              {insights.keyThemes && insights.keyThemes.length > 0 && (
                <div className="border-b border-stone-200/70 pb-4 dark:border-emerald-900/40">
                  <p className="mb-2 text-xs font-semibold text-stone-500 dark:text-stone-400">
                    Central Themes · مرکزی مضامین
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {insights.keyThemes.map((theme, i) => (
                      <div
                        key={i}
                        className="rounded-lg bg-stone-50/80 px-3 py-2.5 dark:bg-[#0D1E17]"
                      >
                        {languageMode !== 'urdu' && (
                          <div className="text-xs font-medium text-stone-800 dark:text-stone-200">
                            {theme.english}
                          </div>
                        )}
                        {languageMode !== 'english' && (
                          <div
                            dir="rtl"
                            className="font-urdu mt-0.5 text-sm text-emerald-900 dark:text-emerald-300"
                          >
                            {theme.urdu}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 1. Shan-e-Nuzul */}
              {(activeTab === 'all' || activeTab === 'shan') && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        01. Shan-e-Nuzul (Occasion of Revelation)
                      </h3>
                      {readAloud && languageMode !== 'english' && insights.shanENuzul.urdu && (
                        <ReadAloudButton
                          audioKey={`surah-${surah.id}-shan`}
                          text={insights.shanENuzul.urdu.slice(0, 2100)}
                          lang="ur-PK"
                          label="سنیں"
                          playingKey={readAloud.playingKey}
                          loadingKey={readAloud.loadingKey}
                          onToggle={readAloud.onToggle}
                        />
                      )}
                    </div>
                    <span dir="rtl" className="font-urdu text-base font-semibold text-emerald-900 dark:text-emerald-300">
                      شانِ نزول و پسِ منظر
                    </span>
                  </div>
                  {languageMode !== 'urdu' && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                      {insights.shanENuzul.english}
                    </p>
                  )}
                  {languageMode !== 'english' && (
                    <p dir="rtl" className="font-urdu whitespace-pre-line text-base leading-loose text-stone-800 dark:text-stone-200">
                      {insights.shanENuzul.urdu}
                    </p>
                  )}
                </div>
              )}

              {/* 2. Tashreeh & Mafhoom */}
              {(activeTab === 'all' || activeTab === 'tashreeh') && (
                <div
                  className={`space-y-2.5 ${
                    activeTab === 'all'
                      ? 'border-t border-stone-200/70 pt-5 dark:border-emerald-900/40'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        02. Tashreeh &amp; Mafhoom (Commentary &amp; Meaning)
                      </h3>
                      {readAloud && languageMode !== 'english' && insights.tashreehMafhoom.urdu && (
                        <ReadAloudButton
                          audioKey={`surah-${surah.id}-tashreeh`}
                          text={insights.tashreehMafhoom.urdu.slice(0, 2100)}
                          lang="ur-PK"
                          label="سنیں"
                          playingKey={readAloud.playingKey}
                          loadingKey={readAloud.loadingKey}
                          onToggle={readAloud.onToggle}
                        />
                      )}
                    </div>
                    <span dir="rtl" className="font-urdu text-base font-semibold text-emerald-900 dark:text-emerald-300">
                      تشریح و مفہوم
                    </span>
                  </div>
                  {languageMode !== 'urdu' && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                      {insights.tashreehMafhoom.english}
                    </p>
                  )}
                  {languageMode !== 'english' && (
                    <p dir="rtl" className="font-urdu whitespace-pre-line text-base leading-loose text-stone-800 dark:text-stone-200">
                      {insights.tashreehMafhoom.urdu}
                    </p>
                  )}
                </div>
              )}

              {/* 3. Khulasah / Conclusion */}
              {(activeTab === 'all' || activeTab === 'khulasah') && (
                <div
                  className={`space-y-2.5 ${
                    activeTab === 'all'
                      ? 'border-t border-stone-200/70 pt-5 dark:border-emerald-900/40'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        03. Khulasah &amp; Conclusion (Takeaway)
                      </h3>
                      {readAloud && languageMode !== 'english' && insights.khulasahConclusion.urdu && (
                        <ReadAloudButton
                          audioKey={`surah-${surah.id}-khulasah`}
                          text={insights.khulasahConclusion.urdu.slice(0, 2100)}
                          lang="ur-PK"
                          label="سنیں"
                          playingKey={readAloud.playingKey}
                          loadingKey={readAloud.loadingKey}
                          onToggle={readAloud.onToggle}
                        />
                      )}
                    </div>
                    <span dir="rtl" className="font-urdu text-base font-semibold text-emerald-900 dark:text-emerald-300">
                      خلاصہ و نتیجہ
                    </span>
                  </div>
                  {languageMode !== 'urdu' && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                      {insights.khulasahConclusion.english}
                    </p>
                  )}
                  {languageMode !== 'english' && (
                    <p dir="rtl" className="font-urdu whitespace-pre-line text-base leading-loose text-stone-800 dark:text-stone-200">
                      {insights.khulasahConclusion.urdu}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
