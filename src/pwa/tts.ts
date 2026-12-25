import { useCallback, useEffect, useRef, useState } from 'react';

export interface VoiceLike {
  lang: string;
  localService?: boolean;
  default?: boolean;
  voiceURI?: string;
  name?: string;
}

function voiceKey(v: VoiceLike): string {
  return (v.voiceURI || v.name || v.lang).toLowerCase();
}

export function findSpanishVoice<T extends VoiceLike>(
  voices: readonly T[],
  preferredKey?: string | null
): T | null {
  const spanish = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
  if (spanish.length === 0) return null;

  if (preferredKey) {
    const kept = spanish.find((v) => voiceKey(v) === preferredKey);
    if (kept) return kept;
  }

  const sorted = [...spanish].sort((a, b) => {
    const aEs = a.lang.toLowerCase() === 'es-es' ? 1 : 0;
    const bEs = b.lang.toLowerCase() === 'es-es' ? 1 : 0;
    if (aEs !== bEs) return bEs - aEs;

    const aDef = a.default ? 1 : 0;
    const bDef = b.default ? 1 : 0;
    if (aDef !== bDef) return bDef - aDef;

    const aLoc = a.localService ? 1 : 0;
    const bLoc = b.localService ? 1 : 0;
    if (aLoc !== bLoc) return bLoc - aLoc;

    return voiceKey(a).localeCompare(voiceKey(b));
  });

  return sorted[0];
}

export function useSpanishTts() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const lockedKeyRef = useRef<string | null>(null);
  const speakTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;

    const refresh = () => {
      try {
        const picked = findSpanishVoice(synth.getVoices(), lockedKeyRef.current);
        if (picked) lockedKeyRef.current = voiceKey(picked);
        setVoice(picked);
      } catch {
        setVoice(null);
      }
    };

    refresh();
    synth.addEventListener?.('voiceschanged', refresh);

    return () => {
      synth.removeEventListener?.('voiceschanged', refresh);
      if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
      try {
        synth.cancel();
      } catch {
        // ignore cancel error
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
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
      if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
      synth.cancel();

      const activeVoice = findSpanishVoice(synth.getVoices(), lockedKeyRef.current) ?? voice;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = activeVoice;
      utterance.lang = activeVoice.lang || 'es-ES';
      utterance.rate = 0.92;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);

      setSpeaking(true);
      speakTimerRef.current = window.setTimeout(() => {
        speakTimerRef.current = null;
        synth.speak(utterance);
      }, 40);
    },
    [voice]
  );

  return { available: Boolean(voice), speaking, speak, stop };
}
