import { useCallback, useEffect, useState } from 'react';

export interface VoiceLike {
  lang: string;
  localService?: boolean;
  name?: string;
}

export function findSpanishVoice<T extends VoiceLike>(voices: readonly T[]): T | null {
  const spanish = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
  if (spanish.length === 0) return null;

  const exactLocal = spanish.find((v) => v.lang.toLowerCase() === 'es-es' && v.localService);
  if (exactLocal) return exactLocal;

  const exact = spanish.find((v) => v.lang.toLowerCase() === 'es-es');
  if (exact) return exact;

  const anyLocal = spanish.find((v) => v.localService);
  return anyLocal ?? spanish[0];
}

export function useSpanishTts() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;

    const refresh = () => {
      try {
        setVoice(findSpanishVoice(synth.getVoices()));
      } catch {
        setVoice(null);
      }
    };

    refresh();
    synth.addEventListener?.('voiceschanged', refresh);

    return () => {
      synth.removeEventListener?.('voiceschanged', refresh);
      try {
        synth.cancel();
      } catch {
        // ignore cancel error
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!voice || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (typeof SpeechSynthesisUtterance === 'undefined') return;

      const synth = window.speechSynthesis;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang || 'es-ES';
      utterance.rate = 0.92;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);

      setSpeaking(true);
      synth.speak(utterance);
    },
    [voice]
  );

  return {
    available: Boolean(voice),
    speaking,
    speak,
    stop
  };
}
