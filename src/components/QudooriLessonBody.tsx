import React from 'react';
import { Check } from 'lucide-react';
import type { ReadAloudLang } from '../hooks/useReadAloud';
import { ReadAloudButton } from './ReadAloudControls';
import type { QudooriLesson, QudooriWordItem } from '../types/quran';

interface QudooriLessonBodyProps {
  lesson: QudooriLesson;
  label: string;
  showNahvi: boolean;
  showSarfi: boolean;
  reviewIds: Set<string>;
  selectedWord: { word: QudooriWordItem; lessonId: string; label: string } | null;
  getWordCardId: (lessonId: string, arabic: string) => string;
  onSelectWord: (item: { word: QudooriWordItem; lessonId: string; label: string }) => void;
  readAloud?: {
    playingKey: string | null;
    loadingKey: string | null;
    onToggle: (params: { key: string; text: string; lang: ReadAloudLang }) => void;
  };
}

export const QudooriLessonBody: React.FC<QudooriLessonBodyProps> = ({
  lesson,
  label,
  showNahvi,
  showSarfi,
  reviewIds,
  selectedWord,
  getWordCardId,
  onSelectWord,
  readAloud,
}) => {
  const fullUrduTranslationText = lesson.lineByLineTranslation
    .map((l) => l.urduSentence)
    .filter(Boolean)
    .join(' ۔ ');
  const commentaryText = [
    lesson.commentary.overviewUrdu,
    ...lesson.commentary.masailUrdu,
  ]
    .filter(Boolean)
    .join(' ۔ ');
  const summaryText = [
    lesson.summary.khulasaUrdu,
    ...lesson.summary.keyPointsUrdu,
  ]
    .filter(Boolean)
    .join(' ۔ ');

  return (
    <div>
      {/* PART 1: اصل عربی عبارت */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              01. Original Arabic Text (With Diacritics)
            </h2>
            {readAloud && (
              <ReadAloudButton
                audioKey={`qudoori-lesson-${lesson.id}-ar`}
                text={lesson.arabicText}
                lang="ar-SA"
                label="عربی سنیں"
                playingKey={readAloud.playingKey}
                loadingKey={readAloud.loadingKey}
                onToggle={readAloud.onToggle}
              />
            )}
          </div>
          <span
            dir="rtl"
            className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
          >
            اصل عربی عبارت (مع اعراب)
          </span>
        </div>
        <p
          dir="rtl"
          className="font-arabic rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 text-2xl sm:text-[28px] leading-[2.2] text-stone-950 dark:border-emerald-900/60 dark:bg-[#11241C] dark:text-stone-50"
        >
          {lesson.arabicText}
        </p>
      </section>

      {/* PART 2: لفظ بہ لفظ ترجمہ */}
      <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
            02. Word-by-Word Translation
          </h2>
          <span
            dir="rtl"
            className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
          >
            لفظ بہ لفظ ترجمہ (کلک کر کے ریویو ڈیک میں محفوظ کریں)
          </span>
        </div>

        <div dir="rtl" className="flex flex-wrap items-stretch gap-2.5 sm:gap-3">
          {lesson.words.map((word, wIdx) => {
            const cardId = getWordCardId(lesson.id, word.arabic);
            const isSelected =
              selectedWord?.lessonId === lesson.id &&
              selectedWord.word.arabic === word.arabic;
            const isSaved = reviewIds.has(cardId);

            return (
              <button
                key={`${lesson.id}-w-${wIdx}`}
                type="button"
                onClick={() => onSelectWord({ word, lessonId: lesson.id, label })}
                className={`flex min-w-[126px] max-w-[230px] flex-col items-center justify-between rounded-xl border px-3.5 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                  isSelected
                    ? 'border-emerald-800 bg-emerald-50/70 ring-1 ring-emerald-800/30 dark:border-emerald-400 dark:bg-[#162E24]'
                    : 'border-stone-200/90 bg-white hover:border-emerald-700/50 hover:bg-stone-50/70 dark:border-emerald-900/60 dark:bg-[#11241C] dark:hover:border-emerald-600/60'
                }`}
              >
                <div className="flex w-full items-center justify-end min-h-[14px]">
                  {isSaved && (
                    <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                  )}
                </div>

                <div className="font-arabic text-2xl text-stone-950 dark:text-stone-50">
                  {word.arabic}
                </div>

                <div className="mt-2 w-full border-t border-stone-100 pt-2 dark:border-emerald-900/40">
                  <div className="font-urdu text-sm font-medium text-emerald-900 dark:text-emerald-300">
                    {word.urduMeaning}
                  </div>
                  <div className="font-urdu mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                    {word.noteUrdu}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* PART 3: بامحاورہ / سطر بہ سطر ترجمہ */}
      <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              03. Line-by-Line Idiomatic Translation
            </h2>
            {readAloud && fullUrduTranslationText && (
              <ReadAloudButton
                audioKey={`qudoori-lesson-${lesson.id}-tr`}
                text={fullUrduTranslationText}
                lang="ur-PK"
                label="ترجمہ سنیں"
                playingKey={readAloud.playingKey}
                loadingKey={readAloud.loadingKey}
                onToggle={readAloud.onToggle}
              />
            )}
          </div>
          <span
            dir="rtl"
            className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
          >
            بامحاورہ / سطر بہ سطر ترجمہ
          </span>
        </div>

        <div className="divide-y divide-stone-200/70 rounded-xl border border-stone-200/90 bg-white dark:divide-emerald-900/50 dark:border-emerald-900/60 dark:bg-[#11241C]">
          {lesson.lineByLineTranslation.map((line, lIdx) => (
            <div key={lIdx} className="space-y-2 p-4 sm:p-5" dir="rtl">
              <p className="font-arabic text-xl leading-[2] text-stone-950 dark:text-stone-50">
                {line.arabicSentence}
              </p>
              <p className="font-urdu text-base sm:text-[17px] leading-loose text-stone-700 dark:text-stone-200">
                {line.urduSentence}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* PART 4: مفصل تشریح اور فقہی مسائل */}
      <section className="mt-8 space-y-5 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              04. Detailed Commentary &amp; Fiqhi Rulings
            </h2>
            {readAloud && commentaryText && (
              <ReadAloudButton
                audioKey={`qudoori-lesson-${lesson.id}-cm`}
                text={commentaryText}
                lang="ur-PK"
                label="تشریح سنیں"
                playingKey={readAloud.playingKey}
                loadingKey={readAloud.loadingKey}
                onToggle={readAloud.onToggle}
              />
            )}
          </div>
          <span
            dir="rtl"
            className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
          >
            مفصل تشریح اور فقہی مسائل
          </span>
        </div>

        <p dir="rtl" className="font-urdu text-xs text-stone-500 dark:text-stone-400">
          {lesson.commentary.sourcesCitedUrdu}
        </p>

        <p
          dir="rtl"
          className="font-urdu text-base sm:text-[17px] leading-loose text-stone-800 dark:text-stone-200"
        >
          {lesson.commentary.overviewUrdu}
        </p>

        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
          <div
            className="space-y-2.5 rounded-xl border border-stone-200/90 bg-white p-5 dark:border-emerald-900/60 dark:bg-[#11241C]"
            dir="rtl"
          >
            <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
              اہم فقہی مسائل
            </h3>
            <ul className="list-disc space-y-2 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
              {lesson.commentary.masailUrdu.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>

          <div
            className="space-y-2.5 rounded-xl border border-stone-200/90 bg-white p-5 dark:border-emerald-900/60 dark:bg-[#11241C]"
            dir="rtl"
          >
            <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
              شرائط و ضوابط
            </h3>
            <ul className="list-disc space-y-2 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
              {lesson.commentary.sharaetUrdu.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>

          <div
            className="space-y-2.5 rounded-xl border border-stone-200/90 bg-white p-5 dark:border-emerald-900/60 dark:bg-[#11241C]"
            dir="rtl"
          >
            <h3 className="font-urdu text-sm font-bold text-emerald-900 dark:text-emerald-300">
              دلائل اور علت
            </h3>
            <ul className="list-disc space-y-2 pr-4 font-urdu text-sm leading-loose text-stone-800 dark:text-stone-200">
              {lesson.commentary.dalailUrdu.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* PART 5: مرکزی خیال (Central Idea) */}
      <section className="mt-8 space-y-3 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              05. Central Idea (Markazi Khayal)
            </h2>
            {readAloud && (lesson.centralIdeaUrdu || lesson.commentary.overviewUrdu) && (
              <ReadAloudButton
                audioKey={`qudoori-lesson-${lesson.id}-idea`}
                text={lesson.centralIdeaUrdu || lesson.commentary.overviewUrdu}
                lang="ur-PK"
                label="مرکزی خیال سنیں"
                playingKey={readAloud.playingKey}
                loadingKey={readAloud.loadingKey}
                onToggle={readAloud.onToggle}
              />
            )}
          </div>
          <span
            dir="rtl"
            className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
          >
            مرکزی خیال
          </span>
        </div>

        <div
          className="rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#11241C]"
          dir="rtl"
        >
          <p className="font-urdu text-base sm:text-[17px] leading-loose text-stone-900 dark:text-stone-100">
            {lesson.centralIdeaUrdu || lesson.commentary.overviewUrdu}
          </p>
        </div>
      </section>

      {/* PART 6: خلاصہ اور نتیجہ */}
      <section className="mt-8 space-y-4 border-t border-stone-200/70 pt-7 dark:border-emerald-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              06. Summary &amp; Conclusion (Khulasa / Natija)
            </h2>
            {readAloud && summaryText && (
              <ReadAloudButton
                audioKey={`qudoori-lesson-${lesson.id}-sum`}
                text={summaryText}
                lang="ur-PK"
                label="خلاصہ سنیں"
                playingKey={readAloud.playingKey}
                loadingKey={readAloud.loadingKey}
                onToggle={readAloud.onToggle}
              />
            )}
          </div>
          <span
            dir="rtl"
            className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
          >
            خلاصہ اور نتیجہ
          </span>
        </div>

        <div
          className="rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 sm:p-6 dark:border-emerald-900/60 dark:bg-[#0E2018]"
          dir="rtl"
        >
          <p className="font-urdu text-base leading-loose text-stone-900 dark:text-stone-100">
            {lesson.summary.khulasaUrdu}
          </p>

          <ul className="mt-4 list-disc space-y-1.5 border-t border-stone-200/80 pr-4 pt-4 font-urdu text-sm leading-loose text-stone-800 dark:border-emerald-900/50 dark:text-stone-200">
            {lesson.summary.keyPointsUrdu.map((pt, pIdx) => (
              <li key={pIdx}>{pt}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Toggleable Nahvi Tarkeeb */}
      {showNahvi && (
        <section className="mt-7 space-y-4 rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 dark:border-emerald-900/60 dark:bg-[#0E2018]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Nahvi Tarkeeb
            </h3>
            <span
              dir="rtl"
              className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
            >
              نحوی ترکیب — {lesson.nahviTarkeeb.sentenceTypeUrdu}
            </span>
          </div>

          <p
            dir="rtl"
            className="font-urdu text-base leading-loose text-stone-800 dark:text-stone-200"
          >
            {lesson.nahviTarkeeb.summaryUrdu}
          </p>

          <div className="overflow-x-auto rounded-lg border border-stone-200/80 bg-white dark:border-emerald-900/50 dark:bg-[#11241C]">
            <table className="w-full border-collapse text-right" dir="rtl">
              <thead>
                <tr className="border-b border-stone-200/80 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/50 dark:bg-[#0B1913] dark:text-stone-300">
                  <th className="px-3.5 py-2.5">الفاظ / مرکب</th>
                  <th className="px-3.5 py-2.5">نحوی حیثیت</th>
                  <th className="px-3.5 py-2.5">اعراب و وضاحت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
                {lesson.nahviTarkeeb.breakdown.map((row, rIdx) => (
                  <tr key={rIdx} className="align-top">
                    <td className="px-3.5 py-2.5 font-arabic text-xl text-stone-950 dark:text-stone-50 whitespace-nowrap">
                      {row.phraseArabic}
                    </td>
                    <td className="px-3.5 py-2.5 font-urdu text-sm font-semibold text-emerald-900 dark:text-emerald-300">
                      {row.roleUrdu}
                    </td>
                    <td className="px-3.5 py-2.5 font-urdu text-sm text-stone-700 dark:text-stone-300">
                      {row.irabUrdu}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Toggleable Sarfi Tahqeeq */}
      {showSarfi && (
        <section className="mt-7 space-y-4 rounded-xl border border-stone-200/90 bg-[#F7F6F1] p-5 dark:border-emerald-900/60 dark:bg-[#0E2018]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Sarfi Tahqeeq
            </h3>
            <span
              dir="rtl"
              className="font-urdu text-base font-bold text-emerald-900 dark:text-emerald-300"
            >
              صرفی تحقیق (مادہ، باب، وزن، صیغہ)
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-stone-200/80 bg-white dark:border-emerald-900/50 dark:bg-[#11241C]">
            <table className="w-full border-collapse text-right" dir="rtl">
              <thead>
                <tr className="border-b border-stone-200/80 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/50 dark:bg-[#0B1913] dark:text-stone-300">
                  <th className="px-3.5 py-2.5">کلمہ</th>
                  <th className="px-3.5 py-2.5 text-center">مادہ</th>
                  <th className="px-3.5 py-2.5 text-center">وزن</th>
                  <th className="px-3.5 py-2.5 text-center">باب</th>
                  <th className="px-3.5 py-2.5">صیغہ و قسم</th>
                  <th className="px-3.5 py-2.5">صرفی وضاحت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
                {lesson.sarfiTahqeeq.words.map((w, sIdx) => (
                  <tr key={sIdx} className="align-top">
                    <td className="px-3.5 py-2.5 font-arabic text-xl text-stone-950 dark:text-stone-50 whitespace-nowrap">
                      {w.wordArabic}
                    </td>
                    <td className="px-3.5 py-2.5 text-center font-arabic text-base text-emerald-900 dark:text-emerald-300 whitespace-nowrap">
                      {w.root}
                    </td>
                    <td className="px-3.5 py-2.5 text-center font-arabic text-base text-stone-700 dark:text-stone-300 whitespace-nowrap">
                      {w.wazn}
                    </td>
                    <td className="px-3.5 py-2.5 text-center font-urdu text-sm text-stone-700 dark:text-stone-300">
                      {w.bab}
                    </td>
                    <td className="px-3.5 py-2.5 font-urdu text-sm font-medium text-emerald-900 dark:text-emerald-300">
                      {w.wordTypeUrdu} · {w.seeghaUrdu}
                    </td>
                    <td className="px-3.5 py-2.5 font-urdu text-sm text-stone-700 dark:text-stone-300">
                      {w.noteUrdu}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
