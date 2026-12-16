import React from 'react';
import { Loader2, Square, Volume2, X } from 'lucide-react';
import {
  MALE_VOICE_OPTIONS,
  type MaleVoiceId,
  type ReadAloudEngine,
  type ReadAloudLang,
} from '../hooks/useReadAloud';

interface ReadAloudButtonProps {
  audioKey: string;
  text: string;
  lang: ReadAloudLang;
  label?: string;
  stopLabel?: string;
  playingKey: string | null;
  loadingKey: string | null;
  onToggle: (params: { key: string; text: string; lang: ReadAloudLang }) => void;
  size?: 'xs' | 'sm';
  title?: string;
}

export const ReadAloudButton: React.FC<ReadAloudButtonProps> = ({
  audioKey,
  text,
  lang,
  label = 'سنیں',
  stopLabel = 'روکیں',
  playingKey,
  loadingKey,
  onToggle,
  size = 'xs',
  title,
}) => {
  const isPlaying = playingKey === audioKey;
  const isLoading = loadingKey === audioKey;

  const sizeClass =
    size === 'sm' ? 'px-3 py-1.5 text-xs gap-1.5' : 'px-2.5 py-1 text-[11px] gap-1';

  return (
    <button
      type="button"
      onClick={() => onToggle({ key: audioKey, text, lang })}
      aria-pressed={isPlaying}
      aria-label={isPlaying ? stopLabel : label}
      title={title || (isPlaying ? stopLabel : label)}
      className={`no-print inline-flex items-center rounded-lg border font-urdu font-semibold transition-colors whitespace-nowrap shrink-0 ${sizeClass} ${
        isPlaying
          ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
          : isLoading
            ? 'border-emerald-700/40 bg-emerald-50/80 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-700/50 hover:bg-emerald-50/60 hover:text-emerald-900 dark:border-emerald-900/70 dark:bg-[#152D23] dark:text-stone-200 dark:hover:border-emerald-500/60 dark:hover:text-emerald-200'
      }`}
    >
      {isLoading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
      ) : isPlaying ? (
        <Square className="h-3 w-3 fill-current shrink-0" />
      ) : (
        <Volume2 className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>{isLoading ? 'تیار...' : isPlaying ? stopLabel : label}</span>
    </button>
  );
};

interface ReadAloudSettingsBarProps {
  voice: MaleVoiceId;
  onVoiceChange: (voice: MaleVoiceId) => void;
  engine: ReadAloudEngine;
  onEngineChange: (engine: ReadAloudEngine) => void;
  playbackRate: number;
  onRateChange: (rate: number) => void;
  playingKey: string | null;
  onStop: () => void;
  notice: string | null;
  onDismissNotice: () => void;
}

const RATES = [0.85, 1, 1.15, 1.25];

export const ReadAloudSettingsBar: React.FC<ReadAloudSettingsBarProps> = ({
  voice,
  onVoiceChange,
  engine,
  onEngineChange,
  playbackRate,
  onRateChange,
  playingKey,
  onStop,
  notice,
  onDismissNotice,
}) => {
  return (
    <div className="no-print space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/90 bg-[#F7F6F1] px-3.5 py-2 dark:border-emerald-900/60 dark:bg-[#0E2018]">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-urdu font-semibold text-emerald-900 dark:text-emerald-300">
            <Volume2 className="h-3.5 w-3.5" />
            <span>آواز (مردانہ):</span>
          </span>

          <div className="inline-flex rounded-lg border border-stone-200 bg-white p-0.5 dark:border-emerald-900/70 dark:bg-[#11241C]">
            <button
              type="button"
              onClick={() => onEngineChange('ai')}
              className={`rounded-md px-2 py-0.5 font-urdu text-[11px] font-medium transition-colors whitespace-nowrap ${
                engine === 'ai'
                  ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
              }`}
            >
              قدرتی آواز
            </button>
            <button
              type="button"
              onClick={() => onEngineChange('browser')}
              className={`rounded-md px-2 py-0.5 font-urdu text-[11px] font-medium transition-colors whitespace-nowrap ${
                engine === 'browser'
                  ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
              }`}
            >
              فوری (مفت)
            </button>
          </div>

          {engine === 'ai' && (
            <label className="inline-flex items-center gap-1.5 font-urdu text-[11px] text-stone-600 dark:text-stone-300">
              <span className="hidden sm:inline">قاری:</span>
              <select
                value={voice}
                onChange={(e) => onVoiceChange(e.target.value as MaleVoiceId)}
                aria-label="Select male voice"
                className="rounded-md border border-stone-200 bg-white px-2 py-1 font-urdu text-[11px] text-stone-800 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100"
              >
                {MALE_VOICE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.labelUrdu}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1 text-[11px] text-stone-600 dark:text-stone-300">
            <span className="font-urdu">رفتار:</span>
            <select
              value={playbackRate}
              onChange={(e) => onRateChange(Number(e.target.value))}
              aria-label="Playback speed"
              className="rounded-md border border-stone-200 bg-white px-1.5 py-0.5 font-mono-tabular text-[11px] text-stone-800 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100"
            >
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {r}x
                </option>
              ))}
            </select>
          </label>

          {playingKey && (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-urdu text-[11px] font-semibold text-red-800 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300 whitespace-nowrap"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>روکیں</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2 dark:border-amber-900/50 dark:bg-amber-950/30">
          <p dir="rtl" className="font-urdu text-xs text-amber-900 dark:text-amber-200">
            {notice}
          </p>
          <button
            type="button"
            onClick={onDismissNotice}
            aria-label="Dismiss audio notice"
            className="rounded p-0.5 text-amber-700 hover:bg-amber-100 dark:text-amber-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
