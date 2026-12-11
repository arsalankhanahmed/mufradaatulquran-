import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { QURAN_AFAAL, QURAN_ASMA } from '../data/afaalAsma';
import type { LanguageDisplayMode, PaginatedVerses, Surah } from '../types/quran';

interface SurahFailItem {
  wordArabic: string;
  pastPresent: string;
  root: string;
  bab: string;
  tenseUrdu: string;
  urdu: string;
  english: string;
  verseKey: string;
}

interface SurahIsmItem {
  wordArabic: string;
  singularPlural: string;
  root: string;
  ismTypeUrdu: string;
  ismTypeEnglish: string;
  urdu: string;
  english: string;
  verseKey: string;
}

interface SurahExtractedData {
  surahId: number;
  afaal: SurahFailItem[];
  asma: SurahIsmItem[];
}

interface AfaalAsmaViewProps {
  currentSurah: Surah | undefined;
  versesData: PaginatedVerses | null;
  languageMode: LanguageDisplayMode;
  onChangeLanguageMode: (mode: LanguageDisplayMode) => void;
  onJumpToLocation: (surahId: number, ayahNumber: number) => void;
}

type SectionTab = 'afaal' | 'asma';
type SourceScope = 'library' | 'surah';

export const AfaalAsmaView: React.FC<AfaalAsmaViewProps> = ({
  currentSurah,
  versesData,
  languageMode,
  onChangeLanguageMode,
  onJumpToLocation,
}) => {
  const [activeTab, setActiveTab] = useState<SectionTab>('afaal');
  const [sourceScope, setSourceScope] = useState<SourceScope>('library');
  const [search, setSearch] = useState('');
  const [verbFilter, setVerbFilter] = useState<'All' | 'Thulathi Mujarrad' | 'Mazeed Feeh'>('All');
  const [ismFilter, setIsmFilter] = useState<
    'All' | 'Attributes & Faith' | 'Creation & Hereafter' | 'People & Qualities' | 'Masadir & Concepts'
  >('All');

  const [surahCache, setSurahCache] = useState<Record<string, SurahExtractedData>>({});
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [surahError, setSurahError] = useState<string | null>(null);

  const currentScopeKey = useMemo(() => {
    if (!currentSurah || !versesData || versesData.verses.length === 0) return '';
    const first = versesData.verses[0].verseKey;
    const last = versesData.verses[versesData.verses.length - 1].verseKey;
    return `${currentSurah.id}:${first}-${last}`;
  }, [currentSurah, versesData]);

  const loadSurahExtraction = async () => {
    if (!currentSurah || !versesData || versesData.verses.length === 0) return;
    if (surahCache[currentScopeKey]) return;

    setLoadingSurah(true);
    setSurahError(null);
    try {
      const payloadVerses = versesData.verses.slice(0, 25).map((v) => ({
        verseKey: v.verseKey,
        arabicText: v.words
          .filter((w) => w.charType === 'word')
          .map((w) => w.textUthmani)
          .join(' '),
      }));

      const res = await fetch('/api/surah-afaal-asma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          surahId: currentSurah.id,
          surahName: currentSurah.nameSimple,
          verses: payloadVerses,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || 'Could not extract Surah Afaal & Asma');
      }
      const data = (await res.json()) as SurahExtractedData;
      setSurahCache((prev) => ({ ...prev, [currentScopeKey]: data }));
    } catch (err: unknown) {
      setSurahError(err instanceof Error ? err.message : 'Extraction failed');
    } finally {
      setLoadingSurah(false);
    }
  };

  const handleScopeChange = (nextScope: SourceScope) => {
    setSourceScope(nextScope);
    if (nextScope === 'surah' && currentScopeKey && !surahCache[currentScopeKey]) {
      void loadSurahExtraction();
    }
  };

  const filteredAfaal = useMemo(() => {
    const q = search.trim().toLowerCase();
    return QURAN_AFAAL.filter((f) => {
      if (verbFilter !== 'All' && f.category !== verbFilter) return false;
      if (!q) return true;
      return (
        f.pastArabic.includes(q) ||
        f.presentArabic.includes(q) ||
        f.masdarArabic.includes(q) ||
        f.root.includes(q) ||
        f.bab.includes(q) ||
        f.transliteration.toLowerCase().includes(q) ||
        f.english.toLowerCase().includes(q) ||
        f.urdu.includes(q)
      );
    });
  }, [search, verbFilter]);

  const filteredAsma = useMemo(() => {
    const q = search.trim().toLowerCase();
    return QURAN_ASMA.filter((n) => {
      if (ismFilter !== 'All' && n.category !== ismFilter) return false;
      if (!q) return true;
      return (
        n.singularArabic.includes(q) ||
        n.pluralArabic.includes(q) ||
        n.root.includes(q) ||
        n.transliteration.toLowerCase().includes(q) ||
        n.english.toLowerCase().includes(q) ||
        n.urdu.includes(q)
      );
    });
  }, [search, ismFilter]);

  const extractedData = currentScopeKey ? surahCache[currentScopeKey] : undefined;

  const filteredExtractedAfaal = useMemo(() => {
    if (!extractedData) return [];
    const q = search.trim().toLowerCase();
    if (!q) return extractedData.afaal;
    return extractedData.afaal.filter(
      (f) =>
        f.wordArabic.includes(q) ||
        f.pastPresent.includes(q) ||
        f.root.includes(q) ||
        f.urdu.includes(q) ||
        f.english.toLowerCase().includes(q),
    );
  }, [extractedData, search]);

  const filteredExtractedAsma = useMemo(() => {
    if (!extractedData) return [];
    const q = search.trim().toLowerCase();
    if (!q) return extractedData.asma;
    return extractedData.asma.filter(
      (n) =>
        n.wordArabic.includes(q) ||
        n.singularPlural.includes(q) ||
        n.root.includes(q) ||
        n.urdu.includes(q) ||
        n.english.toLowerCase().includes(q),
    );
  }, [extractedData, search]);

  const parseVerseLoc = (loc: string) => {
    const [s, a] = loc.split(':').map(Number);
    return { surahId: s || 1, ayah: a || 1 };
  };

  const handleExportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    let rows: string[] = [];
    if (sourceScope === 'library') {
      if (activeTab === 'afaal') {
        rows = [
          ['Past', 'Present', 'Masdar', 'Root', 'Bab', 'Frequency', 'Urdu', 'English'].join(','),
          ...filteredAfaal.map((f) =>
            [
              esc(f.pastArabic),
              esc(f.presentArabic),
              esc(f.masdarArabic),
              esc(f.root),
              esc(f.bab),
              String(f.frequency),
              esc(f.urdu),
              esc(f.english),
            ].join(','),
          ),
        ];
      } else {
        rows = [
          ['Singular', 'Plural', 'Root', 'Type', 'Frequency', 'Urdu', 'English'].join(','),
          ...filteredAsma.map((n) =>
            [
              esc(n.singularArabic),
              esc(n.pluralArabic),
              esc(n.root),
              esc(n.ismTypeUrdu),
              String(n.frequency),
              esc(n.urdu),
              esc(n.english),
            ].join(','),
          ),
        ];
      }
    } else if (extractedData) {
      if (activeTab === 'afaal') {
        rows = [
          ['Verse', 'Verb', 'Past/Present', 'Root', 'Bab', 'Tense', 'Urdu', 'English'].join(','),
          ...filteredExtractedAfaal.map((f) =>
            [
              esc(f.verseKey),
              esc(f.wordArabic),
              esc(f.pastPresent),
              esc(f.root),
              esc(f.bab),
              esc(f.tenseUrdu),
              esc(f.urdu),
              esc(f.english),
            ].join(','),
          ),
        ];
      } else {
        rows = [
          ['Verse', 'Noun', 'Singular/Plural', 'Root', 'Type', 'Urdu', 'English'].join(','),
          ...filteredExtractedAsma.map((n) =>
            [
              esc(n.verseKey),
              esc(n.wordArabic),
              esc(n.singularPlural),
              esc(n.root),
              esc(n.ismTypeUrdu),
              esc(n.urdu),
              esc(n.english),
            ].join(','),
          ),
        ];
      }
    }

    if (rows.length === 0) return;
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mufradaat-${activeTab}-${sourceScope}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 border-b border-stone-200/90 pb-6 dark:border-emerald-900/60 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Quranic Grammar Lexicon · تمام افعال و اسماء بمع اردو و انگریزی ترجمہ
          </p>
          <h1 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Tamam Afaal &amp; Asma (Verbs &amp; Nouns)
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
            Browse Quranic verbs (أفعال) with past, present, masdar, root, and Abwab, alongside
            Quranic nouns (أسماء) with singular/plural forms and Urdu &amp; English translations.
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

      {/* Primary Section Tabs (Afaal vs Asma) + Source Scope (Core Library vs Current Surah) */}
      <div className="no-print mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-xl bg-stone-100 p-1 dark:bg-[#11241C]">
            <button
              type="button"
              onClick={() => setActiveTab('afaal')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'afaal'
                  ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-700 hover:text-stone-950 dark:text-stone-300'
              }`}
            >
              Tamam Afaal · تمام افعال ({sourceScope === 'library' ? QURAN_AFAAL.length : extractedData?.afaal.length ?? 'Surah'})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('asma')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'asma'
                  ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-stone-700 hover:text-stone-950 dark:text-stone-300'
              }`}
            >
              Tamam Asma · تمام اسماء ({sourceScope === 'library' ? QURAN_ASMA.length : extractedData?.asma.length ?? 'Surah'})
            </button>
          </div>

          <div className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-1 dark:border-emerald-900/70 dark:bg-[#11241C]">
            <button
              type="button"
              onClick={() => handleScopeChange('library')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sourceScope === 'library'
                  ? 'bg-stone-900 text-white dark:bg-emerald-500/25 dark:text-emerald-200'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
              }`}
            >
              Quran Core List
            </button>
            <button
              type="button"
              disabled={!currentSurah || !versesData}
              onClick={() => handleScopeChange('surah')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 ${
                sourceScope === 'surah'
                  ? 'bg-stone-900 text-white dark:bg-emerald-500/25 dark:text-emerald-200'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{currentSurah ? `Surah ${currentSurah.nameSimple}` : 'Current Surah'}</span>
            </button>
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Arabic, root, Urdu, English..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none dark:border-emerald-900/70 dark:bg-[#11241C] dark:text-stone-100"
          />
        </div>
      </div>

      {/* Category Filter Row for Core Library */}
      {sourceScope === 'library' && (
        <div className="no-print mb-5 flex flex-wrap items-center gap-1.5">
          {activeTab === 'afaal'
            ? (['All', 'Thulathi Mujarrad', 'Mazeed Feeh'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setVerbFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    verbFilter === cat
                      ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200/70 dark:bg-[#11241C] dark:text-stone-300'
                  }`}
                >
                  {cat === 'Thulathi Mujarrad'
                    ? 'Thulathi Mujarrad · ثلاثی مجرد'
                    : cat === 'Mazeed Feeh'
                      ? 'Mazeed Feeh · مزید فیہ'
                      : 'All Verbs · تمام افعال'}
                </button>
              ))
            : (
                [
                  'All',
                  'Attributes & Faith',
                  'Creation & Hereafter',
                  'People & Qualities',
                  'Masadir & Concepts',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setIsmFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    ismFilter === cat
                      ? 'bg-emerald-900 text-white dark:bg-emerald-500 dark:text-emerald-950'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200/70 dark:bg-[#11241C] dark:text-stone-300'
                  }`}
                >
                  {cat === 'All' ? 'All Nouns · تمام اسماء' : cat}
                </button>
              ))}
        </div>
      )}

      {/* Surah Extraction Loading / Error States */}
      {sourceScope === 'surah' && loadingSurah && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-stone-200 bg-white py-14 text-sm text-stone-600 dark:border-emerald-900/60 dark:bg-[#11241C] dark:text-stone-300">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-800 dark:text-emerald-400" />
          <span>Extracting Afaal &amp; Asma from Surah {currentSurah?.nameSimple}...</span>
        </div>
      )}

      {sourceScope === 'surah' && !loadingSurah && surahError && (
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-6 text-center dark:border-red-900/50 dark:bg-red-950/20">
          <p className="text-sm font-medium text-red-800 dark:text-red-300">{surahError}</p>
          <button
            type="button"
            onClick={() => void loadSurahExtraction()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Extraction</span>
          </button>
        </div>
      )}

      {/* CORE LIBRARY TABLES */}
      {sourceScope === 'library' && activeTab === 'afaal' && (
        <div className="overflow-x-auto rounded-xl border border-stone-200/90 bg-white dark:border-emerald-900/60 dark:bg-[#11241C]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-200/90 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/60 dark:bg-[#0D1E17] dark:text-stone-300">
                <th className="px-4 py-3">فعل (ماضی / مضارع / مصدر)</th>
                <th className="px-4 py-3 text-center">مادہ · Root</th>
                <th className="px-4 py-3 text-center">باب · Bab</th>
                <th className="px-4 py-3 text-right">تعداد</th>
                {languageMode !== 'english' && <th className="px-4 py-3 text-right">اردو ترجمہ</th>}
                {languageMode !== 'urdu' && <th className="px-4 py-3">English Meaning</th>}
                <th className="no-print px-4 py-3 text-right">Surah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
              {filteredAfaal.map((f) => {
                const { surahId, ayah } = parseVerseLoc(f.sampleLocation);
                return (
                  <tr key={f.id} className="hover:bg-stone-50/80 dark:hover:bg-[#162E24]/70">
                    <td className="px-4 py-3.5">
                      <div dir="rtl" className="font-arabic text-2xl text-stone-950 dark:text-stone-50">
                        {f.pastArabic} / {f.presentArabic}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <span className="font-mono">{f.transliteration}</span>
                        <span aria-hidden="true">·</span>
                        <span dir="rtl" className="font-arabic text-base text-stone-600 dark:text-stone-300">
                          مصدر: {f.masdarArabic}
                        </span>
                      </div>
                    </td>
                    <td dir="rtl" className="px-4 py-3.5 text-center font-arabic text-lg text-emerald-900 dark:text-emerald-300 whitespace-nowrap">
                      {f.root}
                    </td>
                    <td dir="rtl" className="px-4 py-3.5 text-center font-urdu text-sm text-stone-700 dark:text-stone-300">
                      <div>{f.bab}</div>
                      <div className="text-xs text-stone-500 dark:text-stone-400">{f.tenseNoteUrdu}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular text-xs font-medium text-stone-600 dark:text-stone-300">
                      {f.frequency.toLocaleString()}×
                    </td>
                    {languageMode !== 'english' && (
                      <td dir="rtl" className="px-4 py-3.5 text-right font-urdu text-base font-medium text-emerald-900 dark:text-emerald-300">
                        {f.urdu}
                      </td>
                    )}
                    {languageMode !== 'urdu' && (
                      <td className="px-4 py-3.5 text-sm font-medium text-stone-800 dark:text-stone-200">
                        {f.english}
                      </td>
                    )}
                    <td className="no-print px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onJumpToLocation(surahId, ayah)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-emerald-900/70 dark:text-stone-200 dark:hover:bg-emerald-900/40 whitespace-nowrap shrink-0"
                      >
                        <span className="font-mono-tabular">{f.sampleLocation}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {sourceScope === 'library' && activeTab === 'asma' && (
        <div className="overflow-x-auto rounded-xl border border-stone-200/90 bg-white dark:border-emerald-900/60 dark:bg-[#11241C]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-200/90 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/60 dark:bg-[#0D1E17] dark:text-stone-300">
                <th className="px-4 py-3">اسم (واحد / جمع)</th>
                <th className="px-4 py-3 text-center">مادہ · Root</th>
                <th className="px-4 py-3">قسمِ اسم · Type</th>
                <th className="px-4 py-3 text-right">تعداد</th>
                {languageMode !== 'english' && <th className="px-4 py-3 text-right">اردو ترجمہ</th>}
                {languageMode !== 'urdu' && <th className="px-4 py-3">English Meaning</th>}
                <th className="no-print px-4 py-3 text-right">Surah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
              {filteredAsma.map((n) => {
                const { surahId, ayah } = parseVerseLoc(n.sampleLocation);
                return (
                  <tr key={n.id} className="hover:bg-stone-50/80 dark:hover:bg-[#162E24]/70">
                    <td className="px-4 py-3.5">
                      <div dir="rtl" className="font-arabic text-2xl text-stone-950 dark:text-stone-50">
                        {n.singularArabic}
                        {n.pluralArabic !== '—' && (
                          <span className="text-stone-400 dark:text-stone-500"> · {n.pluralArabic}</span>
                        )}
                      </div>
                      <div className="font-mono text-xs text-stone-500 dark:text-stone-400">
                        {n.transliteration}
                      </div>
                    </td>
                    <td dir="rtl" className="px-4 py-3.5 text-center font-arabic text-lg text-emerald-900 dark:text-emerald-300 whitespace-nowrap">
                      {n.root}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-medium text-stone-800 dark:text-stone-200">{n.ismTypeEnglish}</div>
                      <div dir="rtl" className="font-urdu text-sm text-stone-500 dark:text-stone-400">
                        {n.ismTypeUrdu}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular text-xs font-medium text-stone-600 dark:text-stone-300">
                      {n.frequency.toLocaleString()}×
                    </td>
                    {languageMode !== 'english' && (
                      <td dir="rtl" className="px-4 py-3.5 text-right font-urdu text-base font-medium text-emerald-900 dark:text-emerald-300">
                        {n.urdu}
                      </td>
                    )}
                    {languageMode !== 'urdu' && (
                      <td className="px-4 py-3.5 text-sm font-medium text-stone-800 dark:text-stone-200">
                        {n.english}
                      </td>
                    )}
                    <td className="no-print px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onJumpToLocation(surahId, ayah)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-emerald-900/70 dark:text-stone-200 dark:hover:bg-emerald-900/40 whitespace-nowrap shrink-0"
                      >
                        <span className="font-mono-tabular">{n.sampleLocation}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CURRENT SURAH EXTRACTED TABLES */}
      {sourceScope === 'surah' && !loadingSurah && !surahError && extractedData && activeTab === 'afaal' && (
        <div className="overflow-x-auto rounded-xl border border-stone-200/90 bg-white dark:border-emerald-900/60 dark:bg-[#11241C]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-200/90 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/60 dark:bg-[#0D1E17] dark:text-stone-300">
                <th className="px-4 py-3">فعل (آیت میں)</th>
                <th className="px-4 py-3 text-center">ماضی / مضارع</th>
                <th className="px-4 py-3 text-center">مادہ · Root</th>
                <th className="px-4 py-3 text-center">باب و صیغہ</th>
                {languageMode !== 'english' && <th className="px-4 py-3 text-right">اردو ترجمہ</th>}
                {languageMode !== 'urdu' && <th className="px-4 py-3">English Meaning</th>}
                <th className="no-print px-4 py-3 text-right">Ayah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
              {filteredExtractedAfaal.map((f, idx) => {
                const { surahId, ayah } = parseVerseLoc(f.verseKey);
                return (
                  <tr key={`${f.verseKey}-${idx}`} className="hover:bg-stone-50/80 dark:hover:bg-[#162E24]/70">
                    <td dir="rtl" className="px-4 py-3.5 font-arabic text-2xl text-stone-950 dark:text-stone-50">
                      {f.wordArabic}
                    </td>
                    <td dir="rtl" className="px-4 py-3.5 text-center font-arabic text-lg text-stone-700 dark:text-stone-300">
                      {f.pastPresent}
                    </td>
                    <td dir="rtl" className="px-4 py-3.5 text-center font-arabic text-lg text-emerald-900 dark:text-emerald-300">
                      {f.root}
                    </td>
                    <td dir="rtl" className="px-4 py-3.5 text-center font-urdu text-sm text-stone-700 dark:text-stone-300">
                      <div>{f.bab}</div>
                      <div className="text-xs text-stone-500 dark:text-stone-400">{f.tenseUrdu}</div>
                    </td>
                    {languageMode !== 'english' && (
                      <td dir="rtl" className="px-4 py-3.5 text-right font-urdu text-base font-medium text-emerald-900 dark:text-emerald-300">
                        {f.urdu}
                      </td>
                    )}
                    {languageMode !== 'urdu' && (
                      <td className="px-4 py-3.5 text-sm font-medium text-stone-800 dark:text-stone-200">
                        {f.english}
                      </td>
                    )}
                    <td className="no-print px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onJumpToLocation(surahId, ayah)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-emerald-900/70 dark:text-stone-200 whitespace-nowrap shrink-0"
                      >
                        <span className="font-mono-tabular">{f.verseKey}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {sourceScope === 'surah' && !loadingSurah && !surahError && extractedData && activeTab === 'asma' && (
        <div className="overflow-x-auto rounded-xl border border-stone-200/90 bg-white dark:border-emerald-900/60 dark:bg-[#11241C]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-200/90 bg-stone-50/70 text-xs font-semibold text-stone-600 dark:border-emerald-900/60 dark:bg-[#0D1E17] dark:text-stone-300">
                <th className="px-4 py-3">اسم (آیت میں)</th>
                <th className="px-4 py-3 text-center">واحد / جمع</th>
                <th className="px-4 py-3 text-center">مادہ · Root</th>
                <th className="px-4 py-3">قسمِ اسم</th>
                {languageMode !== 'english' && <th className="px-4 py-3 text-right">اردو ترجمہ</th>}
                {languageMode !== 'urdu' && <th className="px-4 py-3">English Meaning</th>}
                <th className="no-print px-4 py-3 text-right">Ayah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-emerald-900/40">
              {filteredExtractedAsma.map((n, idx) => {
                const { surahId, ayah } = parseVerseLoc(n.verseKey);
                return (
                  <tr key={`${n.verseKey}-${idx}`} className="hover:bg-stone-50/80 dark:hover:bg-[#162E24]/70">
                    <td dir="rtl" className="px-4 py-3.5 font-arabic text-2xl text-stone-950 dark:text-stone-50">
                      {n.wordArabic}
                    </td>
                    <td dir="rtl" className="px-4 py-3.5 text-center font-arabic text-lg text-stone-700 dark:text-stone-300">
                      {n.singularPlural}
                    </td>
                    <td dir="rtl" className="px-4 py-3.5 text-center font-arabic text-lg text-emerald-900 dark:text-emerald-300">
                      {n.root}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-medium text-stone-800 dark:text-stone-200">{n.ismTypeEnglish}</div>
                      <div dir="rtl" className="font-urdu text-sm text-stone-500 dark:text-stone-400">
                        {n.ismTypeUrdu}
                      </div>
                    </td>
                    {languageMode !== 'english' && (
                      <td dir="rtl" className="px-4 py-3.5 text-right font-urdu text-base font-medium text-emerald-900 dark:text-emerald-300">
                        {n.urdu}
                      </td>
                    )}
                    {languageMode !== 'urdu' && (
                      <td className="px-4 py-3.5 text-sm font-medium text-stone-800 dark:text-stone-200">
                        {n.english}
                      </td>
                    )}
                    <td className="no-print px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onJumpToLocation(surahId, ayah)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-emerald-900/70 dark:text-stone-200 whitespace-nowrap shrink-0"
                      >
                        <span className="font-mono-tabular">{n.verseKey}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
