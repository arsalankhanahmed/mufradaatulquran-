import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

const surahInsightsCache = new Map<number, unknown>();
const ayahTahqeeqCache = new Map<string, unknown>();
const surahAfaalAsmaCache = new Map<string, unknown>();
const mabadiAnalyzeCache = new Map<string, unknown>();
const qudooriLessonCache = new Map<string, unknown>();
const readAloudCache = new Map<string, { mimeType: string; data: string }>();
const MAX_TTS_CACHE_ITEMS = 120;

const ALLOWED_MALE_VOICES = new Set(['Charon', 'Fenrir', 'Puck']);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Dedicated v1beta client for TTS (SDK 3.0+ defaults to v1).
const audioAi =
  process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isDailyQuota =
        msg.includes('per day') ||
        msg.includes('Free Tier') ||
        msg.includes('Quota exceeded');
      if (isDailyQuota) {
        throw new Error(
          'آج کے لیے نیا AI سبق بنانے کی روزانہ حد مکمل ہو چکی ہے۔ تمام پہلے سے تیار شدہ اسباق فوری پڑھنے کے لیے دستیاب ہیں، اور آپ اپنی عبارت چسپاں کر کے دوبارہ بعد میں کوشش کر سکتے ہیں۔',
        );
      }
      const isTransient =
        msg.includes('503') || msg.includes('429') || msg.includes('UNAVAILABLE');
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function formatGeminiError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : fallback;
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) return parsed.error.message;
  } catch {
    // Not raw JSON
  }
  return raw || fallback;
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

app.post('/api/surah-insights', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      surahId?: number;
      nameSimple?: string;
      nameArabic?: string;
      translatedName?: string;
      revelationPlace?: string;
      versesCount?: number;
    };

    const surahId = Number(body.surahId);
    if (!surahId || surahId < 1 || surahId > 114) {
      res.status(400).json({ error: 'Invalid surahId (must be 1–114).' });
      return;
    }

    const cached = surahInsightsCache.get(surahId);
    if (cached) {
      res.json(cached);
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    // Fetch brief chapter info from Quran.com API for historical grounding
    let quranComContext = '';
    try {
      const infoRes = await fetch(`https://api.quran.com/api/v4/chapters/${surahId}/info?language=en`);
      if (infoRes.ok) {
        const infoJson = (await infoRes.json()) as {
          chapter_info?: { short_text?: string; text?: string; source?: string };
        };
        const rawText = infoJson.chapter_info?.text || infoJson.chapter_info?.short_text || '';
        quranComContext = stripHtml(rawText).slice(0, 2200);
      }
    } catch {
      // Continue without external grounding if unavailable
    }

    const prompt = `Provide authentic, scholarly Islamic commentary for Surah ${surahId}: ${body.nameSimple || ''} (${body.nameArabic || ''}, "${body.translatedName || ''}", revealed in ${body.revelationPlace || 'unknown'}, ${body.versesCount || ''} verses).
${quranComContext ? `Historical reference context: ${quranComContext}` : ''}

Return well-structured, clear, respectful explanations in BOTH Urdu (natural scholarly Urdu script) and English for:
1. shanENuzul (Shan-e-Nuzul / Occasion & historical period of revelation)
2. tashreehMafhoom (Overall Tashreeh & Mafhoom / Core message and themes of the Surah)
3. khulasahConclusion (Khulasah / Conclusion & practical takeaway for the reader)
4. keyThemes (3 to 5 concise central themes in both Urdu and English).`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
        systemInstruction:
          'You are an Islamic Quranic scholar and linguist. Provide accurate, mainstream Sunni tafsir context (drawing from classical sources like Ibn Kathir, Maarif-ul-Quran, Tafhim-ul-Quran) in natural, eloquent Urdu script and clear English. Keep each section concise, readable, and strictly factual.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shanENuzul: {
              type: Type.OBJECT,
              properties: {
                urdu: { type: Type.STRING },
                english: { type: Type.STRING },
              },
              required: ['urdu', 'english'],
            },
            tashreehMafhoom: {
              type: Type.OBJECT,
              properties: {
                urdu: { type: Type.STRING },
                english: { type: Type.STRING },
              },
              required: ['urdu', 'english'],
            },
            khulasahConclusion: {
              type: Type.OBJECT,
              properties: {
                urdu: { type: Type.STRING },
                english: { type: Type.STRING },
              },
              required: ['urdu', 'english'],
            },
            keyThemes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  urdu: { type: Type.STRING },
                  english: { type: Type.STRING },
                },
                required: ['urdu', 'english'],
              },
            },
          },
          required: ['shanENuzul', 'tashreehMafhoom', 'khulasahConclusion', 'keyThemes'],
        },
      },
    }));

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    const payload = { surahId, ...parsed };
    surahInsightsCache.set(surahId, payload);
    res.json(payload);
  } catch (err: unknown) {
    res.status(500).json({ error: formatGeminiError(err, 'Failed to generate Surah insights') });
  }
});

app.post('/api/ayah-tahqeeq', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      verseKey?: string;
      arabicText?: string;
      englishTranslation?: string;
      urduTranslation?: string;
      words?: { arabic: string; english: string; urdu: string }[];
    };

    const verseKey = String(body.verseKey || '').trim();
    if (!verseKey || !/^\d+:\d+$/.test(verseKey)) {
      res.status(400).json({ error: 'Invalid verseKey format (expected surah:ayah).' });
      return;
    }

    const cached = ayahTahqeeqCache.get(verseKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    // Optional Tafsir Ibn Kathir Urdu grounding for the ayah
    let urduTafsirSnippet = '';
    try {
      const tafsirRes = await fetch(`https://api.quran.com/api/v4/tafsirs/160/by_ayah/${verseKey}`);
      if (tafsirRes.ok) {
        const tafsirJson = (await tafsirRes.json()) as { tafsir?: { text?: string } };
        urduTafsirSnippet = stripHtml(tafsirJson.tafsir?.text || '').slice(0, 1200);
      }
    } catch {
      // Ignore upstream tafsir failure
    }

    const wordListText = (body.words || [])
      .map((w, idx) => `${idx + 1}. ${w.arabic} (${w.english} / ${w.urdu})`)
      .join('\n');

    const prompt = `Analyze Quran Ayah ${verseKey}:
Arabic: ${body.arabicText || ''}
English: ${body.englishTranslation || ''}
Urdu: ${body.urduTranslation || ''}
Words:
${wordListText}
${urduTafsirSnippet ? `Urdu Tafsir context: ${urduTafsirSnippet}` : ''}

Provide complete, accurate Quranic Arabic linguistic and tafsir analysis in BOTH Urdu and English:
1. nahviTarkeeb (نحوی ترکیب — Arabic syntax & I'rab):
   - sentenceTypeUrdu (e.g. جملہ اسمیہ / جملہ فعلیہ)
   - sentenceTypeEnglish (e.g. Nominal Sentence / Verbal Sentence)
   - summaryUrdu (concise explanation of sentence syntax in Urdu)
   - summaryEnglish (concise explanation of sentence syntax in English)
   - breakdown: phrase-by-phrase grammatical roles (e.g. جار و مجرور، مضاف و مضاف الیہ، مبتدا، خبر، فعل، فاعل، مفعول به، صفت و موصوف) with I'rab (حالتِ رفع/نصب/جر).
2. sarfiTahqeeq (صرفی تحقیق — Arabic morphology):
   - For each Arabic word (or key words in the Ayah, skipping standalone stop symbols):
     - wordArabic
     - root (حروفِ اصلیہ / مادہ separated by spaces, or "حرف" / "ضمیر" if particle/pronoun)
     - bab (باب e.g. نصر، ضرب، سمع، افتعال، تفعیل، or "جامد / حرف")
     - wazn (وزن / morphological pattern e.g. فَعِيل، مَفْعُول، يَفْعَلُ، or "—")
     - wordTypeUrdu (اسم / فعل / حرف + قسم)
     - wordTypeEnglish (Noun / Verb / Particle + subtype)
     - seeghaUrdu (صیغہ: واحد/جمع، مذکر/مؤنث، ماضی/مضارع/امر یا اسم فاعل/مفعول)
     - seeghaEnglish (e.g. 3rd person masculine singular, Active Participle, etc.)
     - derivationNoteUrdu (brief Sarfi note in Urdu)
     - derivationNoteEnglish (brief morphological note in English)
3. tashreehMafhoom (تشریح، مفہوم اور خلاصہ):
   - mafhoomUrdu & mafhoomEnglish (concise Mafhoom / core meaning of the Ayah)
   - tashreehUrdu & tashreehEnglish (clear Tashreeh / commentary)
   - lessonUrdu & lessonEnglish (practical Khulasah / reflection).`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
        systemInstruction:
          'You are a master scholar of Arabic Nahw (نحو), Sarf (صرف), and Quranic Tafsir. Use classical Arabic-Urdu terminology accurately (مبتدا، خبر، فاعل، مفعول، جار مجرور، مضاف الیہ، صیغہ، باب، مادہ، وزن) alongside clear English equivalents.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nahviTarkeeb: {
              type: Type.OBJECT,
              properties: {
                sentenceTypeUrdu: { type: Type.STRING },
                sentenceTypeEnglish: { type: Type.STRING },
                summaryUrdu: { type: Type.STRING },
                summaryEnglish: { type: Type.STRING },
                breakdown: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phraseArabic: { type: Type.STRING },
                      roleUrdu: { type: Type.STRING },
                      roleEnglish: { type: Type.STRING },
                      irabDetailUrdu: { type: Type.STRING },
                      irabDetailEnglish: { type: Type.STRING },
                    },
                    required: [
                      'phraseArabic',
                      'roleUrdu',
                      'roleEnglish',
                      'irabDetailUrdu',
                      'irabDetailEnglish',
                    ],
                  },
                },
              },
              required: [
                'sentenceTypeUrdu',
                'sentenceTypeEnglish',
                'summaryUrdu',
                'summaryEnglish',
                'breakdown',
              ],
            },
            sarfiTahqeeq: {
              type: Type.OBJECT,
              properties: {
                words: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      wordArabic: { type: Type.STRING },
                      root: { type: Type.STRING },
                      bab: { type: Type.STRING },
                      wazn: { type: Type.STRING },
                      wordTypeUrdu: { type: Type.STRING },
                      wordTypeEnglish: { type: Type.STRING },
                      seeghaUrdu: { type: Type.STRING },
                      seeghaEnglish: { type: Type.STRING },
                      derivationNoteUrdu: { type: Type.STRING },
                      derivationNoteEnglish: { type: Type.STRING },
                    },
                    required: [
                      'wordArabic',
                      'root',
                      'bab',
                      'wazn',
                      'wordTypeUrdu',
                      'wordTypeEnglish',
                      'seeghaUrdu',
                      'seeghaEnglish',
                      'derivationNoteUrdu',
                      'derivationNoteEnglish',
                    ],
                  },
                },
              },
              required: ['words'],
            },
            tashreehMafhoom: {
              type: Type.OBJECT,
              properties: {
                mafhoomUrdu: { type: Type.STRING },
                mafhoomEnglish: { type: Type.STRING },
                tashreehUrdu: { type: Type.STRING },
                tashreehEnglish: { type: Type.STRING },
                lessonUrdu: { type: Type.STRING },
                lessonEnglish: { type: Type.STRING },
              },
              required: [
                'mafhoomUrdu',
                'mafhoomEnglish',
                'tashreehUrdu',
                'tashreehEnglish',
                'lessonUrdu',
                'lessonEnglish',
              ],
            },
          },
          required: ['nahviTarkeeb', 'sarfiTahqeeq', 'tashreehMafhoom'],
        },
      },
    }));

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    const payload = { verseKey, ...parsed };
    ayahTahqeeqCache.set(verseKey, payload);
    res.json(payload);
  } catch (err: unknown) {
    res.status(500).json({ error: formatGeminiError(err, 'Failed to generate Ayah Tahqeeq') });
  }
});

app.post('/api/surah-afaal-asma', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      surahId?: number;
      surahName?: string;
      verses?: { verseKey: string; arabicText: string }[];
    };

    const surahId = Number(body.surahId);
    const verses = Array.isArray(body.verses) ? body.verses.slice(0, 25) : [];
    if (!surahId || verses.length === 0) {
      res.status(400).json({ error: 'Invalid surahId or empty verses list.' });
      return;
    }

    const cacheKey = `${surahId}:${verses[0]?.verseKey || ''}-${verses[verses.length - 1]?.verseKey || ''}`;
    const cached = surahAfaalAsmaCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    const verseLines = verses.map((v) => `${v.verseKey}: ${v.arabicText}`).join('\n');
    const prompt = `From Surah ${surahId} (${body.surahName || ''}), extract the distinct Quranic Verbs (أفعال) and Nouns (أسماء) appearing in these verses:
${verseLines}

Return two structured lists in BOTH Urdu and English:
1. afaal (Verbs / افعال): each verb as it appears in the verse, its past/present root form, root letters, Bab, tense/mood in Urdu & English, Urdu translation, English translation, and verseKey.
2. asma (Nouns / اسماء): each distinct noun/adjective/verbal noun (excluding simple particles like في/من/على), singular/plural form, root letters, noun type in Urdu & English, Urdu translation, English translation, and verseKey.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a Quranic Arabic grammarian (Nahw & Sarf scholar). Accurately classify verbs (أفعال) and nouns (أسماء) from the provided verses and supply crisp Urdu and English translations.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              afaal: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    wordArabic: { type: Type.STRING },
                    pastPresent: { type: Type.STRING },
                    root: { type: Type.STRING },
                    bab: { type: Type.STRING },
                    tenseUrdu: { type: Type.STRING },
                    urdu: { type: Type.STRING },
                    english: { type: Type.STRING },
                    verseKey: { type: Type.STRING },
                  },
                  required: [
                    'wordArabic',
                    'pastPresent',
                    'root',
                    'bab',
                    'tenseUrdu',
                    'urdu',
                    'english',
                    'verseKey',
                  ],
                },
              },
              asma: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    wordArabic: { type: Type.STRING },
                    singularPlural: { type: Type.STRING },
                    root: { type: Type.STRING },
                    ismTypeUrdu: { type: Type.STRING },
                    ismTypeEnglish: { type: Type.STRING },
                    urdu: { type: Type.STRING },
                    english: { type: Type.STRING },
                    verseKey: { type: Type.STRING },
                  },
                  required: [
                    'wordArabic',
                    'singularPlural',
                    'root',
                    'ismTypeUrdu',
                    'ismTypeEnglish',
                    'urdu',
                    'english',
                    'verseKey',
                  ],
                },
              },
            },
            required: ['afaal', 'asma'],
          },
        },
      }),
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    const payload = { surahId, ...parsed };
    surahAfaalAsmaCache.set(cacheKey, payload);
    res.json(payload);
  } catch (err: unknown) {
    res.status(500).json({ error: formatGeminiError(err, 'Failed to extract Surah Afaal & Asma') });
  }
});

app.post('/api/mabadi-analyze', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      chapterId?: string;
      chapterTitleArabic?: string;
      chapterTitleUrdu?: string;
      arabicText?: string;
    };

    const chapterId = String(body.chapterId || '').trim();
    const arabicText = String(body.arabicText || '').trim();

    if (!chapterId || !arabicText) {
      res.status(400).json({ error: 'براہِ کرم باب منتخب کریں اور عربی عبارت درج کریں۔' });
      return;
    }

    if (arabicText.length > 2500) {
      res.status(400).json({
        error: 'عبارت بہت طویل ہے؛ براہِ کرم ایک وقت میں زیادہ سے زیادہ 2500 حروف کا اقتباس چسپاں کریں۔',
      });
      return;
    }

    const cacheKey = `${chapterId}:${arabicText.replace(/\s+/g, ' ')}`;
    const cached = mabadiAnalyzeCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    const prompt = `Analyze the following Arabic passage from the Hanafi Usul al-Fiqh textbook "Mabadi al-Usul" (مبادئ الأصول) by Mufti Saeed Ahmad Palanpuri (رحمہ اللہ):

Chapter: ${body.chapterTitleArabic || ''} (${body.chapterTitleUrdu || ''})
Arabic Passage (عبارت):
${arabicText}

Return the COMPLETE analysis strictly in eloquent, accurate scholarly **Urdu script** (using classical Arabic-Urdu terms for Nahw, Sarf, and Hanafi Usul al-Fiqh — NO English translations anywhere):
1. words: word-by-word breakdown of every meaningful Arabic word in the passage (in exact order), giving:
   - arabic: the word with clear diacritics where helpful
   - urduMeaning: concise contextual Urdu meaning
   - wordClassUrdu: short grammatical label in Urdu (e.g. اسم / مضاف, فعلِ ماضی, حرفِ جر, صفت)
2. urduTranslation: smooth, faithful flowing Urdu translation (بامحاورہ اردو ترجمہ).
3. tashreehUrdu: clear scholarly Tashreeh & Mafhoom (تشریح و مفہوم) explaining the Usul al-Fiqh concepts, key terms, and Hanafi legal context with brief practical example if relevant.
4. khulasaUrdu: concise Khulasa (خلاصہ — 2 to 3 crisp Urdu sentences summarizing the passage).
5. conclusionUrdu: clear Conclusion / Practical Principle (نتیجہ / حاصلِ بحث — the rule/takeaway a Dars-e-Nizami student should memorize).
6. nahviTarkeeb (نحوی ترکیب):
   - sentenceTypeUrdu (e.g. جملہ اسمیہ خبریہ / جملہ فعلیہ)
   - summaryUrdu (concise overall syntactic overview in Urdu)
   - breakdown: phrase-by-phrase grammatical roles (phraseArabic, roleUrdu, irabUrdu).
7. sarfiTahqeeq (صرفی تحقیق):
   - words: morphology for the key/derived Arabic words in the passage (wordArabic, root, bab, wazn, wordTypeUrdu, seeghaUrdu, noteUrdu).`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior Dars-e-Nizami teacher specializing in Hanafi Usul al-Fiqh (especially Mabadi al-Usul by Mufti Saeed Ahmad Palanpuri and Usul al-Shashi), Arabic Nahw (نحو), and Arabic Sarf (صرف). Respond exclusively in natural, clear scholarly Urdu script with accurate classical Arabic grammar and Usuli terminology.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              words: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    arabic: { type: Type.STRING },
                    urduMeaning: { type: Type.STRING },
                    wordClassUrdu: { type: Type.STRING },
                  },
                  required: ['arabic', 'urduMeaning', 'wordClassUrdu'],
                },
              },
              urduTranslation: { type: Type.STRING },
              tashreehUrdu: { type: Type.STRING },
              khulasaUrdu: { type: Type.STRING },
              conclusionUrdu: { type: Type.STRING },
              nahviTarkeeb: {
                type: Type.OBJECT,
                properties: {
                  sentenceTypeUrdu: { type: Type.STRING },
                  summaryUrdu: { type: Type.STRING },
                  breakdown: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        phraseArabic: { type: Type.STRING },
                        roleUrdu: { type: Type.STRING },
                        irabUrdu: { type: Type.STRING },
                      },
                      required: ['phraseArabic', 'roleUrdu', 'irabUrdu'],
                    },
                  },
                },
                required: ['sentenceTypeUrdu', 'summaryUrdu', 'breakdown'],
              },
              sarfiTahqeeq: {
                type: Type.OBJECT,
                properties: {
                  words: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        wordArabic: { type: Type.STRING },
                        root: { type: Type.STRING },
                        bab: { type: Type.STRING },
                        wazn: { type: Type.STRING },
                        wordTypeUrdu: { type: Type.STRING },
                        seeghaUrdu: { type: Type.STRING },
                        noteUrdu: { type: Type.STRING },
                      },
                      required: [
                        'wordArabic',
                        'root',
                        'bab',
                        'wazn',
                        'wordTypeUrdu',
                        'seeghaUrdu',
                        'noteUrdu',
                      ],
                    },
                  },
                },
                required: ['words'],
              },
            },
            required: [
              'words',
              'urduTranslation',
              'tashreehUrdu',
              'khulasaUrdu',
              'conclusionUrdu',
              'nahviTarkeeb',
              'sarfiTahqeeq',
            ],
          },
        },
      }),
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    const payload = {
      id: `mabadi-${Date.now()}`,
      chapterId,
      chapterTitleArabic: body.chapterTitleArabic || '',
      chapterTitleUrdu: body.chapterTitleUrdu || '',
      createdAt: Date.now(),
      arabicText,
      ...parsed,
    };

    mabadiAnalyzeCache.set(cacheKey, payload);
    res.json(payload);
  } catch (err: unknown) {
    res.status(500).json({ error: formatGeminiError(err, 'عبارت کی تحقیق میں خرابی پیش آئی۔') });
  }
});

app.post('/api/qudoori-lesson', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      kitabId?: string;
      babId?: string | null;
      paragraphIndex?: number;
      titleArabic?: string;
      titleUrdu?: string;
      arabicText?: string;
    };

    const kitabId = String(body.kitabId || '').trim();
    const babId = body.babId ? String(body.babId).trim() : null;
    const paragraphIndex =
      typeof body.paragraphIndex === 'number' && Number.isFinite(body.paragraphIndex) && body.paragraphIndex > 0
        ? Math.floor(body.paragraphIndex)
        : undefined;
    const titleArabic = String(body.titleArabic || '').trim();
    const titleUrdu = String(body.titleUrdu || '').trim();
    const customArabic = String(body.arabicText || '').trim();

    if (!kitabId) {
      res.status(400).json({ error: 'براہِ کرم کتاب یا باب منتخب کریں۔' });
      return;
    }

    const excludedIds = ['taharah', 'salah', 'zakah', 'sawm', 'hajj'];
    if (excludedIds.includes(kitabId.toLowerCase())) {
      res.status(400).json({
        error: 'اس نصاب میں عبادات (طہارت، نماز، زکوٰۃ، روزہ، حج) کے ابواب شامل نہیں ہیں۔',
      });
      return;
    }

    if (customArabic.length > 2500) {
      res.status(400).json({
        error: 'عبارت بہت طویل ہے (زیادہ سے زیادہ 2500 حروف درج کریں)۔',
      });
      return;
    }

    const cacheKey = `${kitabId}::${babId || 'root'}::${paragraphIndex ?? 'custom'}::${customArabic.replace(/\s+/g, ' ')}`;
    const cached = qudooriLessonCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    const sourceMode = customArabic && !paragraphIndex ? 'custom' : 'curriculum';
    const userPrompt = customArabic
      ? `آپ ایک ماہر حنفی مفتی اور درسِ نظامی کے مدرس ہیں جو مختصر القدوری (اللباب، الجوهرة النيرة، اور الهدایة کی روشنی میں) پڑھا رہے ہیں۔
منتخب باب: ${titleArabic} (${titleUrdu})${paragraphIndex ? ` — فقرہ نمبر ${paragraphIndex}` : ''}
عربی عبارت:
"""
${customArabic}
"""
انتہائی اہم ہدایت: دی گئی عربی عبارت کا کوئی ایک جملہ، مسئلہ یا شرط ہرگز حذف یا مختصر نہ کریں۔ پوری عبارت کا مکمل 6 حصوں پر مشتمل اردو درس تیار کریں:
1. arabicText: پوری اصل عربی عبارت بغیر کسی حذف کے، مکمل اور درست اعراب کے ساتھ۔
2. words: عبارت کے تمام اہم و بنیادی الفاظ کا تسلسل کے ساتھ لفظ بہ لفظ اردو ترجمہ (زیادہ سے زیادہ 35 کلمات، مختصر صرفی/فقہی اشارہ کے ساتھ) تاکہ کوئی اہم لفظ نہ چھوٹے۔
3. lineByLineTranslation: عبارت کے ہر ایک جملے/مسئلے کو ترتیب سے الگ سطر میں لکھ کر اس کا مکمل بامحاورہ اردو ترجمہ (کوئی جملہ نہ چھوڑیں)۔
4. commentary: مستند شرح (اللباب، الجوهرة النيرة، الهدایة)؛ اس عبارت کے ہر فقہی مسئلے، اختلافِ ائمہ (اگر ہو)، شرائط اور دلائل/علت کی واضح نکات میں تشریح کریں۔
5. centralIdeaUrdu: اس فقرے کا مرکزی خیال (مقصدِ تشریع اور فقہی روح کا جامع بیان، 2 تا 3 سطروں میں)۔
6. summary: جامع خلاصہ/نتیجہ اور 3 تا 5 امتحانی نکات۔
آخر میں nahviTarkeeb (4 تا 6 اہم مرکبات) اور sarfiTahqeeq (5 تا 8 اہم کلمات) شامل کریں۔`
      : `آپ ایک ماہر حنفی مفتی اور درسِ نظامی کے مدرس ہیں جو مختصر القدوری (اللباب، الجوهرة النيرة، اور الهدایة کی روشنی میں) پڑھا رہے ہیں۔
منتخب کتاب/باب: ${titleArabic} (${titleUrdu})
اس باب کی ایک مشہور، بنیادی اور مکمل عربی عبارت (اعراب کے ساتھ) منتخب کر کے اس کا 6 حصوں پر مشتمل اردو درس تیار کریں:
1. arabicText: اصل عربی عبارت مکمل اعراب کے ساتھ۔
2. words: اہم الفاظ کا لفظ بہ لفظ اردو ترجمہ (14 تا 24 کلمات، مادہ یا فقہی اشارہ کے ساتھ)۔
3. lineByLineTranslation: ہر جملے کا سطر بہ سطر بامحاورہ اردو ترجمہ۔
4. commentary: مستند شرح (اللباب، الجوهرة النيرة، الهدایة)؛ 3 تا 5 نکات ہر حصے (مسائل، شرائط، دلائل/علت) میں۔
5. centralIdeaUrdu: عبارت کا واضح مرکزی خیال (2 سطروں میں)۔
6. summary: جامع خلاصہ/نتیجہ اور 3 تا 4 امتحانی نکات۔
آخر میں nahviTarkeeb (4 تا 5 اہم مرکبات) اور sarfiTahqeeq (4 تا 6 اہم کلمات) شامل کریں۔ عبادات (طہارت، نماز، زکوٰۃ، روزہ، حج) شامل نہ کریں۔`;

    const interaction = await withRetry(
      () =>
        ai.interactions.create({
          model: 'gemini-4-hydrogen',
          store: false,
        system_instruction:
          'You are an expert Hanafi Fiqh scholar (Mufti) teaching Mukhtasar al-Qudoori in Dars-e-Nizami using classical commentaries (Al-Lubab fi Sharh al-Kitab, Al-Jawharah al-Nayyirah, Al-Hidayah). Respond strictly in JSON matching the schema. Write all explanations in clear scholarly Urdu script (keep Arabic matn and grammatical/root terms in Arabic with accurate diacritics). Never include Ibadat chapters (Taharah, Salah, Zakah, Sawm, Hajj).',
        input: userPrompt,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              arabicText: { type: 'string' },
              words: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    arabic: { type: 'string' },
                    urduMeaning: { type: 'string' },
                    noteUrdu: { type: 'string' },
                  },
                  required: ['arabic', 'urduMeaning', 'noteUrdu'],
                },
              },
              lineByLineTranslation: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    arabicSentence: { type: 'string' },
                    urduSentence: { type: 'string' },
                  },
                  required: ['arabicSentence', 'urduSentence'],
                },
              },
              commentary: {
                type: 'object',
                properties: {
                  sourcesCitedUrdu: { type: 'string' },
                  overviewUrdu: { type: 'string' },
                  masailUrdu: { type: 'array', items: { type: 'string' } },
                  sharaetUrdu: { type: 'array', items: { type: 'string' } },
                  dalailUrdu: { type: 'array', items: { type: 'string' } },
                },
                required: [
                  'sourcesCitedUrdu',
                  'overviewUrdu',
                  'masailUrdu',
                  'sharaetUrdu',
                  'dalailUrdu',
                ],
              },
              centralIdeaUrdu: { type: 'string' },
              summary: {
                type: 'object',
                properties: {
                  khulasaUrdu: { type: 'string' },
                  keyPointsUrdu: { type: 'array', items: { type: 'string' } },
                },
                required: ['khulasaUrdu', 'keyPointsUrdu'],
              },
              nahviTarkeeb: {
                type: 'object',
                properties: {
                  sentenceTypeUrdu: { type: 'string' },
                  summaryUrdu: { type: 'string' },
                  breakdown: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        phraseArabic: { type: 'string' },
                        roleUrdu: { type: 'string' },
                        irabUrdu: { type: 'string' },
                      },
                      required: ['phraseArabic', 'roleUrdu', 'irabUrdu'],
                    },
                  },
                },
                required: ['sentenceTypeUrdu', 'summaryUrdu', 'breakdown'],
              },
              sarfiTahqeeq: {
                type: 'object',
                properties: {
                  words: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        wordArabic: { type: 'string' },
                        root: { type: 'string' },
                        bab: { type: 'string' },
                        wazn: { type: 'string' },
                        wordTypeUrdu: { type: 'string' },
                        seeghaUrdu: { type: 'string' },
                        noteUrdu: { type: 'string' },
                      },
                      required: [
                        'wordArabic',
                        'root',
                        'bab',
                        'wazn',
                        'wordTypeUrdu',
                        'seeghaUrdu',
                        'noteUrdu',
                      ],
                    },
                  },
                },
                required: ['words'],
              },
            },
            required: [
              'arabicText',
              'words',
              'lineByLineTranslation',
              'commentary',
              'centralIdeaUrdu',
              'summary',
              'nahviTarkeeb',
              'sarfiTahqeeq',
            ],
          },
        },
      }),
      1,
    );

    const parsed = JSON.parse((interaction.output_text ?? '{}').trim()) as Record<string, unknown>;
    const payload = {
      id: `qudoori-${Date.now()}`,
      kitabId,
      babId,
      ...(paragraphIndex !== undefined ? { paragraphIndex } : {}),
      titleArabic,
      titleUrdu,
      sourceMode,
      createdAt: Date.now(),
      ...parsed,
    };

    qudooriLessonCache.set(cacheKey, payload);
    res.json(payload);
  } catch (err: unknown) {
    res.status(500).json({
      error: formatGeminiError(err, 'مختصر القدوری کا سبق تیار کرنے میں خرابی پیش آئی۔'),
    });
  }
});

app.post('/api/read-aloud', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      text?: string;
      language?: string;
      voice?: string;
    };

    const rawText = String(body.text || '').replace(/\s+/g, ' ').trim();
    if (!rawText) {
      res.status(400).json({ error: 'پڑھنے کے لیے کوئی متن موجود نہیں۔' });
      return;
    }

    if (rawText.length > 2200) {
      res.status(400).json({
        error: 'متن بہت طویل ہے؛ براہِ کرم مختصر حصہ پڑھ کر سنائیں۔',
      });
      return;
    }

    const language = body.language === 'ar-SA' ? 'ar-SA' : 'ur-PK';
    const voice =
      typeof body.voice === 'string' && ALLOWED_MALE_VOICES.has(body.voice)
        ? body.voice
        : 'Charon';

    const cacheKey = `${voice}::${language}::${rawText}`;
    const cached = readAloudCache.get(cacheKey);
    if (cached) {
      res.json({ ...cached, voice, language, cached: true });
      return;
    }

    if (process.env.ENABLE_PAID_TTS !== 'true') {
      res.status(403).json({
        error: 'قدرتی آواز ابھی بند ہے۔ فوری (مفت) مردانہ آواز استعمال ہو رہی ہے۔',
        paidDisabled: true,
        fallbackAllowed: true,
      });
      return;
    }

    if (!audioAi) {
      res.status(503).json({
        error: 'Gemini آڈیو سروس دستیاب نہیں ہے۔',
        quotaExceeded: false,
        fallbackAllowed: true,
      });
      return;
    }

    const style =
      language === 'ar-SA'
        ? 'Calm, dignified, clear male Islamic scholar reading classical Arabic jurisprudence (fiqh) text slowly with accurate pronunciation and vowel endings.'
        : 'Warm, dignified, clear male Dars-e-Nizami teacher reading scholarly Urdu translation and commentary at a calm, measured teaching pace.';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: rawText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({
        error: 'آڈیو تیار نہیں ہو سکی۔',
        fallbackAllowed: true,
      });
      return;
    }

    const result = {
      mimeType: audio.mime_type || 'audio/wav',
      data: audio.data,
    };

    if (readAloudCache.size >= MAX_TTS_CACHE_ITEMS) {
      const firstKey = readAloudCache.keys().next().value;
      if (firstKey) readAloudCache.delete(firstKey);
    }
    readAloudCache.set(cacheKey, result);

    res.json({ ...result, voice, language, cached: false });
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const isQuota =
      rawMsg.includes('429') ||
      rawMsg.includes('Quota exceeded') ||
      rawMsg.includes('per day') ||
      rawMsg.includes('Free Tier') ||
      rawMsg.includes('RESOURCE_EXHAUSTED');
    res.status(isQuota ? 429 : 500).json({
      error: isQuota
        ? 'قدرتی آواز (AI TTS) کی روزانہ حد مکمل ہو چکی ہے۔ ابھی براؤزر کی مردانہ آواز سے سنایا جا رہا ہے۔'
        : formatGeminiError(err, 'آڈیو تیار کرنے میں خرابی پیش آئی۔'),
      quotaExceeded: isQuota,
      fallbackAllowed: true,
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
