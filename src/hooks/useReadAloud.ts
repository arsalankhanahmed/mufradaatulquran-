import { useCallback, useEffect, useRef, useState } from 'react';

export type MaleVoiceId = 'Charon' | 'Fenrir' | 'Puck';
export type ReadAloudEngine = 'ai' | 'browser';
export type ReadAloudLang = 'ar-SA' | 'ur-PK';

export const MALE_VOICE_OPTIONS: Array<{
  id: MaleVoiceId;
  labelUrdu: string;
  labelShort: string;
}> = [
  { id: 'Charon', labelUrdu: 'وقار بھری آواز (عالم)', labelShort: 'وقار' },
  { id: 'Fenrir', labelUrdu: 'گہری مردانہ آواز', labelShort: 'گہرا' },
  { id: 'Puck', labelUrdu: 'واضح اور رواں آواز', labelShort: 'واضح' },
];

const VOICE_KEY = 'mufradaat_tts_voice';
const ENGINE_KEY = 'mufradaat_tts_engine_v2';
const RATE_KEY = 'mufradaat_tts_rate';

const FEMALE_NAME_HINTS = [
  'female',
  'woman',
  'laila',
  'zariyah',
  'salma',
  'fatima',
  'sana',
  'uzma',
  'hoda',
  'maryam',
  'noura',
  'amira',
  'zeina',
  'samira',
  'ayesha',
  'aisha',
  'saira',
  'hina',
  'mariam',
  'nadia',
  'yasmin',
  'khadija',
  'zoya',
  'hana',
  'zira',
  'hazel',
  'samantha',
  'karen',
  'moira',
  'tessa',
  'fiona',
  'veena',
];

const MALE_NAME_HINTS = [
  'male',
  'man',
  'majed',
  'maged',
  'tariq',
  'naayf',
  'hamed',
  'shakir',
  'asad',
  'salman',
  'hamza',
  'omar',
  'ahmed',
  'ali',
  'bilal',
  'hassan',
  'hussein',
  'khalid',
  'ibrahim',
  'yusuf',
  'david',
  'mark',
  'daniel',
  'rishi',
  'prabhat',
  'madhur',
];

function splitIntoSpeechChunks(text: string, maxLen = 190): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const parts = cleaned
    .split(/(?<=[۔.!?؟؛:])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buf = '';

  const pushLongPart = (part: string) => {
    const words = part.split(' ');
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > maxLen) {
        if (cur) chunks.push(cur);
        cur = w;
      } else {
        cur = cur ? `${cur} ${w}` : w;
      }
    }
    if (cur) chunks.push(cur);
  };

  for (const part of parts) {
    if (part.length > maxLen) {
      if (buf) {
        chunks.push(buf);
        buf = '';
      }
      pushLongPart(part);
      continue;
    }
    if ((buf + ' ' + part).trim().length > maxLen) {
      if (buf) chunks.push(buf);
      buf = part;
    } else {
      buf = buf ? `${buf} ${part}` : part;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

function pickMaleBrowserVoice(
  voices: SpeechSynthesisVoice[],
  lang: ReadAloudLang,
): { voice: SpeechSynthesisVoice | null; pitchedDown: boolean } {
  if (voices.length === 0) return { voice: null, pitchedDown: true };

  const prefix = lang === 'ar-SA' ? 'ar' : 'ur';
  const fallbackPrefixes = lang === 'ar-SA' ? ['ar', 'ur', 'fa'] : ['ur', 'hi', 'ar'];

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const l = v.lang.toLowerCase();
    const n = v.name.toLowerCase();

    let score = 0;
    if (l.startsWith(prefix)) score += 100;
    else {
      const idx = fallbackPrefixes.findIndex((p) => l.startsWith(p));
      if (idx >= 0) score += 60 - idx * 15;
      else return -1000;
    }

    if (MALE_NAME_HINTS.some((h) => n.includes(h))) score += 50;
    if (FEMALE_NAME_HINTS.some((h) => n.includes(h))) score -= 60;
    if (v.localService) score += 5;
    return score;
  };

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;
  for (const v of voices) {
    const s = scoreVoice(v);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }

  if (!best) return { voice: null, pitchedDown: true };
  const nameLower = best.name.toLowerCase();
  const isConfirmedMale = MALE_NAME_HINTS.some((h) => nameLower.includes(h));
  return { voice: best, pitchedDown: !isConfirmedMale };
}

function base64ToWavUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function useReadAloud() {
  const [voice, setVoiceState] = useState<MaleVoiceId>(() => {
    try {
      const saved = localStorage.getItem(VOICE_KEY);
      if (saved === 'Charon' || saved === 'Fenrir' || saved === 'Puck') return saved;
    } catch {
      // Ignore storage error
    }
    return 'Charon';
  });

  const [engine, setEngineState] = useState<ReadAloudEngine>(() => {
    try {
      const saved = localStorage.getItem(ENGINE_KEY);
      if (saved === 'ai' || saved === 'browser') return saved;
    } catch {
      // Ignore storage error
    }
    return 'browser';
  });

  const [playbackRate, setPlaybackRateState] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(RATE_KEY));
      if (saved >= 0.7 && saved <= 1.5) return saved;
    } catch {
      // Ignore storage error
    }
    return 1;
  });

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<'ai' | 'browser' | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobCacheRef = useRef<Map<string, string>>(new Map());
  const sessionIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const setVoice = useCallback((next: MaleVoiceId) => {
    setVoiceState(next);
    try {
      localStorage.setItem(VOICE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const setEngine = useCallback((next: ReadAloudEngine) => {
    setEngineState(next);
    setNotice(null);
    try {
      localStorage.setItem(ENGINE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const setPlaybackRate = useCallback((next: number) => {
    setPlaybackRateState(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
    try {
      localStorage.setItem(RATE_KEY, String(next));
    } catch {
      // Ignore
    }
  }, []);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingKey(null);
    setLoadingKey(null);
    setActiveSource(null);
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const speakWithBrowser = useCallback(
    (key: string, text: string, lang: ReadAloudLang, mySession: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setNotice('اس براؤزر میں پڑھ کر سنانے کی سہولت دستیاب نہیں ہے۔');
        setPlayingKey(null);
        setLoadingKey(null);
        setActiveSource(null);
        return;
      }

      const synth = window.speechSynthesis;
      synth.cancel();

      const chunks = splitIntoSpeechChunks(text, 190);
      if (chunks.length === 0) {
        setPlayingKey(null);
        setLoadingKey(null);
        return;
      }

      const voices = synth.getVoices();
      const { voice: pickedVoice, pitchedDown } = pickMaleBrowserVoice(voices, lang);

      setLoadingKey(null);
      setPlayingKey(key);
      setActiveSource('browser');

      const speakChunk = (idx: number) => {
        if (sessionIdRef.current !== mySession) return;
        if (idx >= chunks.length) {
          setPlayingKey(null);
          setActiveSource(null);
          return;
        }

        const utter = new SpeechSynthesisUtterance(chunks[idx]);
        utter.lang = pickedVoice?.lang || lang;
        if (pickedVoice) utter.voice = pickedVoice;
        // Gently lower pitch toward a calm male tone when OS doesn't expose a confirmed male voice.
        utter.pitch = pitchedDown ? 0.8 : 0.94;
        utter.rate = Math.min(1.4, Math.max(0.65, playbackRate * (lang === 'ar-SA' ? 0.92 : 0.96)));
        utter.onend = () => {
          if (sessionIdRef.current !== mySession) return;
          speakChunk(idx + 1);
        };
        utter.onerror = () => {
          if (sessionIdRef.current !== mySession) return;
          setPlayingKey(null);
          setActiveSource(null);
        };
        synth.speak(utter);
      };

      speakChunk(0);
    },
    [playbackRate],
  );

  const playWavUrl = useCallback(
    (key: string, url: string, mySession: number) => {
      if (sessionIdRef.current !== mySession) return;
      const audio = new Audio(url);
      audio.playbackRate = playbackRate;
      audioRef.current = audio;

      audio.onended = () => {
        if (sessionIdRef.current !== mySession) return;
        audioRef.current = null;
        setPlayingKey(null);
        setActiveSource(null);
      };

      audio.onerror = () => {
        if (sessionIdRef.current !== mySession) return;
        audioRef.current = null;
        setPlayingKey(null);
        setActiveSource(null);
        setNotice('آڈیو چلانے میں خرابی پیش آئی۔');
      };

      setLoadingKey(null);
      setPlayingKey(key);
      setActiveSource('ai');
      void audio.play().catch(() => {
        if (sessionIdRef.current !== mySession) return;
        setPlayingKey(null);
        setActiveSource(null);
        setNotice('براہِ کرم آڈیو چلانے کے لیے بٹن دوبارہ دبائیں۔');
      });
    },
    [playbackRate],
  );

  const toggleSpeak = useCallback(
    async (params: { key: string; text: string; lang: ReadAloudLang }) => {
      const { key, text, lang } = params;
      const cleaned = text.replace(/\s+/g, ' ').trim();
      if (!cleaned) return;

      if (playingKey === key || loadingKey === key) {
        stop();
        return;
      }

      stop();
      setNotice(null);
      const mySession = sessionIdRef.current;

      if (engine === 'browser') {
        speakWithBrowser(key, cleaned, lang, mySession);
        return;
      }

      // Check local WAV cache first (instant replay, zero API cost)
      const cacheText = cleaned.slice(0, 2150);
      const cacheKey = `${voice}::${lang}::${cacheText}`;
      const cachedUrl = blobCacheRef.current.get(cacheKey);
      if (cachedUrl) {
        playWavUrl(key, cachedUrl, mySession);
        return;
      }

      setLoadingKey(key);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/read-aloud', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cacheText,
            language: lang,
            voice,
          }),
          signal: controller.signal,
        });

        if (sessionIdRef.current !== mySession) return;

        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as {
            error?: string;
            fallbackAllowed?: boolean;
          };
          setNotice(
            errBody.error ||
              'قدرتی آواز ابھی دستیاب نہیں؛ براؤزر کی مردانہ آواز سے سنایا جا رہا ہے۔',
          );
          if (errBody.fallbackAllowed !== false) {
            speakWithBrowser(key, cleaned, lang, mySession);
          } else {
            setLoadingKey(null);
          }
          return;
        }

        const payload = (await res.json()) as { mimeType?: string; data?: string };
        if (sessionIdRef.current !== mySession) return;

        if (!payload.data) {
          setNotice('آڈیو موصول نہیں ہوئی؛ براؤزر کی آواز استعمال ہو رہی ہے۔');
          speakWithBrowser(key, cleaned, lang, mySession);
          return;
        }

        const url = base64ToWavUrl(payload.data, payload.mimeType || 'audio/wav');
        blobCacheRef.current.set(cacheKey, url);
        playWavUrl(key, url, mySession);
      } catch (err: unknown) {
        if (sessionIdRef.current !== mySession) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setNotice('قدرتی آواز سے رابطہ نہ ہو سکا؛ براؤزر کی مردانہ آواز استعمال ہو رہی ہے۔');
        speakWithBrowser(key, cleaned, lang, mySession);
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [engine, loadingKey, playWavUrl, playingKey, speakWithBrowser, stop, voice],
  );

  // Preload OS speech voices early so male voice picking works on first click.
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.getVoices();
    const handleVoices = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoices);
    };
  }, []);

  useEffect(() => {
    const cache = blobCacheRef.current;
    return () => {
      stop();
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, [stop]);

  return {
    voice,
    setVoice,
    engine,
    setEngine,
    playbackRate,
    setPlaybackRate,
    playingKey,
    loadingKey,
    activeSource,
    notice,
    clearNotice,
    toggleSpeak,
    stop,
  };
}
