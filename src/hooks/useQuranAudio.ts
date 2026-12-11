import { useCallback, useEffect, useRef, useState } from 'react';
import { getVerseAudioUrl, getWordAudioUrl } from '../services/quranApi';
import type { AudioSegment } from '../types/quran';

interface PlayingVerseState {
  verseKey: string;
  activeWordPosition: number | null;
  isPlaying: boolean;
}

export function useQuranAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const segmentsRef = useRef<AudioSegment[]>([]);
  const [playingWordKey, setPlayingWordKey] = useState<string | null>(null);
  const [verseState, setVerseState] = useState<PlayingVerseState>({
    verseKey: '',
    activeWordPosition: null,
    isPlaying: false,
  });

  const stopAll = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    segmentsRef.current = [];
    setPlayingWordKey(null);
    setVerseState({ verseKey: '', activeWordPosition: null, isPlaying: false });
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const playWord = useCallback(
    (audioPath: string | null, wordKey: string) => {
      const url = getWordAudioUrl(audioPath);
      if (!url) return;

      stopAll();
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingWordKey(wordKey);

      audio.onended = () => {
        setPlayingWordKey((prev) => (prev === wordKey ? null : prev));
      };
      audio.onerror = () => {
        setPlayingWordKey((prev) => (prev === wordKey ? null : prev));
      };

      void audio.play().catch(() => {
        setPlayingWordKey(null);
      });
    },
    [stopAll],
  );

  const toggleVerse = useCallback(
    (verseKey: string, audioPath: string | null, segments: AudioSegment[], onEndedNext?: () => void) => {
      if (verseState.isPlaying && verseState.verseKey === verseKey) {
        stopAll();
        return;
      }

      const url = getVerseAudioUrl(audioPath);
      if (!url) return;

      stopAll();
      const audio = new Audio(url);
      audioRef.current = audio;
      segmentsRef.current = segments;

      setVerseState({
        verseKey,
        activeWordPosition: null,
        isPlaying: true,
      });

      audio.ontimeupdate = () => {
        const ms = audio.currentTime * 1000;
        const hit = segmentsRef.current.find((s) => ms >= s.startMs && ms <= s.endMs);
        setVerseState((prev) => {
          const nextPos = hit ? hit.wordPosition : prev.activeWordPosition;
          if (prev.activeWordPosition === nextPos) return prev;
          return { ...prev, activeWordPosition: nextPos };
        });
      };

      audio.onended = () => {
        setVerseState({ verseKey: '', activeWordPosition: null, isPlaying: false });
        if (onEndedNext) onEndedNext();
      };

      audio.onerror = () => {
        setVerseState({ verseKey: '', activeWordPosition: null, isPlaying: false });
      };

      void audio.play().catch(() => {
        setVerseState({ verseKey: '', activeWordPosition: null, isPlaying: false });
      });
    },
    [stopAll, verseState.isPlaying, verseState.verseKey],
  );

  return {
    playingWordKey,
    verseState,
    playWord,
    toggleVerse,
    stopAll,
  };
}
