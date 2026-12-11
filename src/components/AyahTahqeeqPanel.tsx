import React, { useState } from 'react';
import { Loader2, RefreshCw, X } from 'lucide-react';
import type { AyahTahqeeq, LanguageDisplayMode } from '../types/quran';

interface AyahTahqeeqPanelProps {
  verseKey: string;
  languageMode: LanguageDisplayMode;
  showNahvi: boolean;
  showSarfi: boolean;
  showTashreeh: boolean;
  data: AyahTahqeeq | undefined;
  loading: boolean;
  error: string | undefined;
  onRetry: () => void;
  onClose: () => void;
}

type LocalFocus = 'auto' | 'nahvi' | 'sarfi' | 'tashreeh' | 'all';

export const AyahTahqeeqPanel: React.FC<AyahTahqeeqPanelProps> = ({
  verseKey,
  languageMode,
  showNahvi,
  showSarfi,
  showTashreeh,
  data,
  loading,
  error,
  onRetry,
  onClose,
}) => {
  const [focus, setFocus] = useState<LocalFocus>('auto');

  const effectiveNahvi =
    focus === 'all' || focus === 'nahvi' || (focus === 'auto' && (showNahvi || (!showSarfi && !showTashreeh)));
  const effectiveSarfi =
    focus === 'all' || focus === 'sarfi' || (focus === 'auto' && (showSarfi || (!showNahvi && !showTashreeh)));
  const effectiveTashreeh =
    focus === 'all' || focus === 'tashreeh' || (focus === 'auto' && showTashreeh);

  return (
    <div className="mt-6 rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#0E2018]">
      {/* Panel Header */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-3.5 dark:border-emerald-900/50">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tabular text-xs font-semibold text-emerald-900 dark:text-emerald-300">
            Ayah {verseKey}
          </span>
          <span className="text-stone-300 dark:text-emerald-800" aria-hidden="true">
            ·
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-stone-200/60 p-0.5 dark:bg-[#0B1913]">
            {(
              [
                { id: 'auto', label: 'Active View' },
                { id: 'nahvi', label: 'نحوی ترکیب · Nahvi' },
                { id: 'sarfi', label: 'صرفی تحقیق · Sarfi' },
                { id: 'tashreeh', label: 'تشریح و مفہوم · Tashreeh' },
                { id: 'all', label: 'All' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFocus(tab.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  focus === tab.id
                    ? 'bg-white text-emerald-950 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={`Close analysis for Ayah ${verseKey}`}
          className="rounded-md p-1 text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 dark:hover:bg-emerald-900/40 dark:hover:text-stone-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-3 py-8 text-sm text-stone-600 dark:text-stone-300">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-800 dark:text-emerald-400" />
          <span>Preparing Nahvi Tarkeeb, Sarfi Tahqeeq &amp; Tashreeh for Ayah {verseKey}...</span>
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
            <span>Retry Analysis</span>
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="space-y-7">
          {/* 1. Nahvi Tarkeeb (Syntax & Grammar) */}
          {effectiveNahvi && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Nahvi Tarkeeb (Syntax &amp; Grammatical Structure)
                </h4>
                <span dir="rtl" className="font-urdu text-base font-semibold text-emerald-900 dark:text-emerald-300">
                  نحوی ترکیب
                </span>
              </div>

              <div className="rounded-lg bg-white p-4 dark:bg-[#11241C]">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  {languageMode !== 'urdu' && (
                    <span className="font-semibold text-emerald-900 dark:text-emerald-300">
                      {data.nahviTarkeeb.sentenceTypeEnglish}
                    </span>
                  )}
                  {languageMode !== 'english' && (
                    <span dir="rtl" className="font-urdu text-sm font-semibold text-emerald-900 dark:text-emerald-300">
                      {data.nahviTarkeeb.sentenceTypeUrdu}
                    </span>
                  )}
                </div>

                {languageMode !== 'urdu' && (
                  <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                    {data.nahviTarkeeb.summaryEnglish}
                  </p>
                )}
                {languageMode !== 'english' && (
                  <p dir="rtl" className="font-urdu mt-2 text-base leading-loose text-stone-800 dark:text-stone-200">
                    {data.nahviTarkeeb.summaryUrdu}
                  </p>
                )}
              </div>

              <div className="overflow-x-auto rounded-lg border border-stone-200/80 bg-white dark:border-emerald-900/50 dark:bg-[#11241C]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-stone-200/80 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/50 dark:bg-[#0B1913] dark:text-stone-300">
                      <th className="px-3.5 py-2.5 text-right">الفاظ</th>
                      {languageMode !== 'urdu' && <th className="px-3.5 py-2.5">Grammatical Role</th>}
                      {languageMode !== 'english' && <th className="px-3.5 py-2.5 text-right">نحوی حیثیت</th>}
                      {languageMode !== 'urdu' && <th className="px-3.5 py-2.5">I&apos;rab</th>}
                      {languageMode !== 'english' && <th className="px-3.5 py-2.5 text-right">اعراب و وضاحت</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
                    {data.nahviTarkeeb.breakdown.map((row, idx) => (
                      <tr key={idx} className="align-top">
                        <td dir="rtl" className="px-3.5 py-2.5 text-right font-arabic text-xl text-stone-950 dark:text-stone-50 whitespace-nowrap">
                          {row.phraseArabic}
                        </td>
                        {languageMode !== 'urdu' && (
                          <td className="px-3.5 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200">
                            {row.roleEnglish}
                          </td>
                        )}
                        {languageMode !== 'english' && (
                          <td dir="rtl" className="px-3.5 py-2.5 text-right font-urdu text-sm font-medium text-emerald-900 dark:text-emerald-300">
                            {row.roleUrdu}
                          </td>
                        )}
                        {languageMode !== 'urdu' && (
                          <td className="px-3.5 py-2.5 text-xs text-stone-600 dark:text-stone-400">
                            {row.irabDetailEnglish}
                          </td>
                        )}
                        {languageMode !== 'english' && (
                          <td dir="rtl" className="px-3.5 py-2.5 text-right font-urdu text-sm text-stone-700 dark:text-stone-300">
                            {row.irabDetailUrdu}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 2. Sarfi Tahqeeq (Morphology) */}
          {effectiveSarfi && (
            <section
              className={`space-y-4 ${
                effectiveNahvi
                  ? 'border-t border-stone-200/80 pt-6 dark:border-emerald-900/50'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Sarfi Tahqeeq (Word Morphology, Root &amp; Pattern)
                </h4>
                <span dir="rtl" className="font-urdu text-base font-semibold text-emerald-900 dark:text-emerald-300">
                  صرفی تحقیق
                </span>
              </div>

              <div className="overflow-x-auto rounded-lg border border-stone-200/80 bg-white dark:border-emerald-900/50 dark:bg-[#11241C]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-stone-200/80 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/50 dark:bg-[#0B1913] dark:text-stone-300">
                      <th className="px-3.5 py-2.5 text-right">کلمہ</th>
                      <th className="px-3.5 py-2.5 text-center">مادہ · Root</th>
                      <th className="px-3.5 py-2.5 text-center">وزن · Wazn</th>
                      <th className="px-3.5 py-2.5 text-center">باب · Bab</th>
                      {languageMode !== 'urdu' && <th className="px-3.5 py-2.5">Seegha &amp; Form</th>}
                      {languageMode !== 'english' && <th className="px-3.5 py-2.5 text-right">صیغہ و صرفی وضاحت</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
                    {data.sarfiTahqeeq.words.map((w, idx) => (
                      <tr key={idx} className="align-top">
                        <td dir="rtl" className="px-3.5 py-3 text-right font-arabic text-xl text-stone-950 dark:text-stone-50 whitespace-nowrap">
                          {w.wordArabic}
                        </td>
                        <td dir="rtl" className="px-3.5 py-3 text-center font-arabic text-base text-emerald-900 dark:text-emerald-300 whitespace-nowrap">
                          {w.root}
                        </td>
                        <td dir="rtl" className="px-3.5 py-3 text-center font-arabic text-base text-stone-700 dark:text-stone-300 whitespace-nowrap">
                          {w.wazn}
                        </td>
                        <td dir="rtl" className="px-3.5 py-3 text-center font-urdu text-sm text-stone-700 dark:text-stone-300">
                          {w.bab}
                        </td>
                        {languageMode !== 'urdu' && (
                          <td className="px-3.5 py-3 text-xs text-stone-700 dark:text-stone-300">
                            <div className="font-semibold text-stone-900 dark:text-stone-100">
                              {w.wordTypeEnglish}
                            </div>
                            <div className="mt-0.5 text-stone-600 dark:text-stone-400">
                              {w.seeghaEnglish}
                            </div>
                            <div className="mt-1 text-stone-500 dark:text-stone-400">
                              {w.derivationNoteEnglish}
                            </div>
                          </td>
                        )}
                        {languageMode !== 'english' && (
                          <td dir="rtl" className="px-3.5 py-3 text-right font-urdu text-sm text-stone-800 dark:text-stone-200">
                            <div className="font-semibold text-emerald-900 dark:text-emerald-300">
                              {w.wordTypeUrdu} · {w.seeghaUrdu}
                            </div>
                            <div className="mt-0.5 text-stone-700 dark:text-stone-300">
                              {w.derivationNoteUrdu}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 3. Tashreeh, Mafhoom & Khulasah */}
          {effectiveTashreeh && (
            <section
              className={`space-y-4 ${
                effectiveNahvi || effectiveSarfi
                  ? 'border-t border-stone-200/80 pt-6 dark:border-emerald-900/50'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Tashreeh, Mafhoom &amp; Khulasah
                </h4>
                <span dir="rtl" className="font-urdu text-base font-semibold text-emerald-900 dark:text-emerald-300">
                  تشریح، مفہوم اور خلاصہ
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg bg-white p-4 dark:bg-[#11241C]">
                  <div className="mb-1.5 text-xs font-semibold text-stone-500 dark:text-stone-400">
                    Mafhoom · مفہوم
                  </div>
                  {languageMode !== 'urdu' && (
                    <p className="text-sm leading-relaxed text-stone-800 dark:text-stone-200">
                      {data.tashreehMafhoom.mafhoomEnglish}
                    </p>
                  )}
                  {languageMode !== 'english' && (
                    <p dir="rtl" className="font-urdu mt-2 text-base leading-loose text-emerald-950 dark:text-emerald-200">
                      {data.tashreehMafhoom.mafhoomUrdu}
                    </p>
                  )}
                </div>

                <div className="rounded-lg bg-white p-4 dark:bg-[#11241C]">
                  <div className="mb-1.5 text-xs font-semibold text-stone-500 dark:text-stone-400">
                    Khulasah / Key Takeaway · خلاصہ
                  </div>
                  {languageMode !== 'urdu' && (
                    <p className="text-sm leading-relaxed text-stone-800 dark:text-stone-200">
                      {data.tashreehMafhoom.lessonEnglish}
                    </p>
                  )}
                  {languageMode !== 'english' && (
                    <p dir="rtl" className="font-urdu mt-2 text-base leading-loose text-emerald-950 dark:text-emerald-200">
                      {data.tashreehMafhoom.lessonUrdu}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-lg bg-white p-4 dark:bg-[#11241C]">
                <div className="mb-1.5 text-xs font-semibold text-stone-500 dark:text-stone-400">
                  Detailed Tashreeh · تفصیلی تشریح
                </div>
                {languageMode !== 'urdu' && (
                  <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                    {data.tashreehMafhoom.tashreehEnglish}
                  </p>
                )}
                {languageMode !== 'english' && (
                  <p dir="rtl" className="font-urdu mt-2 text-base leading-loose text-stone-800 dark:text-stone-200">
                    {data.tashreehMafhoom.tashreehUrdu}
                  </p>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
