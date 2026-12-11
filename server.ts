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

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('429') || msg.includes('UNAVAILABLE');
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
