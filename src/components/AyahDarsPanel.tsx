import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Loader2, RefreshCw, X } from 'lucide-react';
import type { ReadAloudLang } from '../hooks/useReadAloud';
import { URDU_TAFSIR_SOURCES } from '../services/tafsirService';
import type {
  AyahDarsData,
  LanguageDisplayMode,
  UrduTafsirSourceId,
} from '../types/quran';
import { ReadAloudButton } from './ReadAloudControls';

interface AyahDarsPanelProps {
  verseKey: string;
  languageMode: LanguageDisplayMode;
  tafsirSourceId: UrduTafsirSourceId;
  onChangeTafsirSource: (id: UrduTafsirSourceId) => void;
  data: AyahDarsData | undefined;
  loading: boolean;
  error: string | undefined;
  onRetry: () => void;
  onClose: () => void;
  readAloud?: {
    playingKey: string | null;
    loadingKey: string | null;
    onToggle: (params: { key: string; text: string; lang: ReadAloudLang }) => void;
  };
}

export const AyahDarsPanel: React.FC<AyahDarsPanelProps> = ({
  verseKey,
  languageMode,
  tafsirSourceId,
  onChangeTafsirSource,
  data,
  loading,
  error,
  onRetry,
  onClose,
  readAloud,
}) => {
  const [expandedFull, setExpandedFull] = useState(false);

  const rangeLabel =
    data && data.coveredVerses.length > 1
      ? `${data.coveredVerses[0]} – ${data.coveredVerses[data.coveredVerses.length - 1]}`
      : verseKey;

  const isLongUrdu = Boolean(data?.urduText && data.urduText.length > 1100);
  const isLongEnglish = Boolean(data?.englishText && data.englishText.length > 1100);

  const visibleUrdu =
    data?.urduText && !expandedFull && isLongUrdu
      ? `${data.urduText.slice(0, 1050).trim()}…`
      : data?.urduText || '';
  const visibleEnglish =
    data?.englishText && !expandedFull && isLongEnglish
      ? `${data.englishText.slice(0, 1050).trim()}…`
      : data?.englishText || '';

  return (
    <div className="mt-5 rounded-xl border border-emerald-800/20 bg-[#F7F6F1] p-4 sm:p-5 dark:border-emerald-800/60 dark:bg-[#0E2018]">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 pb-3 dark:border-emerald-900/50">
        <div className="flex flex-wrap items-center gap-2">
          <BookOpen className="h-4 w-4 text-emerald-800 dark:text-emerald-400" />
          <span dir="rtl" className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
            درسِ آیت و تفسیر ({rangeLabel})
          </span>

          {languageMode !== 'english' && (
            <select
              aria-label="Urdu Tafsir source"
              value={tafsirSourceId}
              onChange={(e) => onChangeTafsirSource(e.target.value as UrduTafsirSourceId)}
              className="rounded-md border border-stone-200 bg-white px-2 py-1 font-urdu text-xs text-stone-700 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-200"
            >
              {URDU_TAFSIR_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.labelUrdu}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          {readAloud && data?.urduText && languageMode !== 'english' && (
            <ReadAloudButton
              audioKey={`ayah-dars-${tafsirSourceId}-${verseKey}`}
              text={data.urduText.slice(0, 2100)}
              lang="ur-PK"
              label="تفسیر سنیں"
              playingKey={readAloud.playingKey}
              loadingKey={readAloud.loadingKey}
              onToggle={readAloud.onToggle}
            />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close Tafsir for Ayah ${verseKey}`}
            className="rounded-md p-1 text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 dark:hover:bg-emerald-900/40 dark:hover:text-stone-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2.5 py-6 text-xs text-stone-600 dark:text-stone-300">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-800 dark:text-emerald-400" />
          <span className="font-urdu">تفسیر و درسِ قرآن لوڈ ہو رہا ہے...</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 text-center dark:border-red-900/50 dark:bg-red-950/20">
          <p className="font-urdu text-xs font-medium text-red-800 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="space-y-4">
          {languageMode !== 'english' && visibleUrdu && (
            <div className="rounded-lg bg-white p-4 dark:bg-[#11241C]" dir="rtl">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-300">
                <span className="font-urdu font-bold">{data.urduSourceName}</span>
                {data.coveredVerses.length > 1 && (
                  <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-stone-400">
                    آیات {rangeLabel} کا مشترکہ درس
                  </span>
                )}
              </div>
              <p className="font-urdu whitespace-pre-line text-base leading-loose text-stone-800 dark:text-stone-200">
                {visibleUrdu}
              </p>
            </div>
          )}

          {languageMode !== 'urdu' && visibleEnglish && (
            <div className="rounded-lg bg-white p-4 dark:bg-[#11241C]">
              <div className="mb-1.5 text-xs font-semibold text-stone-500 dark:text-stone-400">
                {data.englishSourceName}
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                {visibleEnglish}
              </p>
            </div>
          )}

          {(isLongUrdu || isLongEnglish) && (
            <div className="no-print flex justify-end">
              <button
                type="button"
                onClick={() => setExpandedFull((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-800/30 bg-white px-3 py-1.5 font-urdu text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700/60 dark:bg-[#11241C] dark:text-emerald-300"
              >
                {expandedFull ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>مختصر دکھائیں</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span>مکمل تفسیر پڑھیں</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
