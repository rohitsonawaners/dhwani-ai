import { useCallback, useEffect, useRef, useState } from 'react';
import { detectTextLanguage } from '../utils/languageDetect.js';

const HINDI_PATTERNS = [
  /kalpana/i,
  /swara/i,
  /heera/i,
  /madhur/i,
  /google.*(hi-in|hindi|हिन्दी)/i,
  /hi-in/i,
  /en-in/i,
];

const ENGLISH_PATTERNS = [
  /neerja/i,
  /heera/i,
  /en-in/i,
  /jenny/i,
  /aria/i,
  /samantha/i,
  /zira/i,
  /google.*english/i,
  /en-us/i,
  /en-gb/i,
  /female/i,
  /^en/i,
];

function normalizeForSpeech(text) {
  return String(text || '')
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}]/gu, '')
    .replace(/[*#_~`]/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/,/g, ', ')
    .replace(/\./g, '. ')
    .trim();
}

function findBestVoice(voices, patterns) {
  for (const pattern of patterns) {
    const match = voices.find((v) => pattern.test(v.name) || pattern.test(v.lang));
    if (match) return match;
  }
  return null;
}

export function useSpeechSynthesis({ isMuted, rate, pitch, selectedVoiceName }) {
  const [voices, setVoices] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const voicesRef = useRef([]);
  const cancelledManuallyRef = useRef(false);

  useEffect(() => {
    if (!supported) return undefined;

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      voicesRef.current = list;
      setVoices(list);
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      cancelledManuallyRef.current = true;
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const hasIndianVoice = voices.some((v) => /hi-in|en-in|hindi|kalpana|swara|neerja|heera/i.test(`${v.name} ${v.lang}`));

  const activeVoice =
    (selectedVoiceName && voices.find((v) => v.name === selectedVoiceName)) ||
    findBestVoice(voices, HINDI_PATTERNS) ||
    voices.find((v) => /female|zira|samantha/i.test(v.name)) ||
    voices[0] ||
    null;

  const stop = useCallback(() => {
    cancelledManuallyRef.current = true;
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text, lang = null, { onEnd } = {}) => {
      if (isMuted || !supported) {
        onEnd?.();
        return;
      }

      cancelledManuallyRef.current = true;
      window.speechSynthesis.cancel();
      const cleaned = normalizeForSpeech(text);
      if (!cleaned) {
        onEnd?.();
        return;
      }

      const targetLang =
        lang === 'hindi' || lang === 'hi' || lang === 'hinglish'
          ? 'hi'
          : lang === 'english' || lang === 'en'
            ? 'en'
            : detectTextLanguage(cleaned);

      const utterance = new SpeechSynthesisUtterance(cleaned);
      const list = voicesRef.current;

      if (selectedVoiceName) {
        const manual = list.find((v) => v.name === selectedVoiceName);
        if (manual) {
          utterance.voice = manual;
          utterance.lang = manual.lang;
        }
      }

      if (!utterance.voice) {
        const match = findBestVoice(list, targetLang === 'hi' ? HINDI_PATTERNS : ENGLISH_PATTERNS);
        if (match) {
          utterance.voice = match;
          utterance.lang = match.lang || (targetLang === 'hi' ? 'hi-IN' : 'en-IN');
        } else {
          utterance.lang = targetLang === 'hi' ? 'hi-IN' : 'en-IN';
        }
      }

      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.volume = 1;
      cancelledManuallyRef.current = false;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        if (!cancelledManuallyRef.current) {
          onEnd?.();
        }
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
      };

      window.speechSynthesis.speak(utterance);
    },
    [isMuted, pitch, rate, selectedVoiceName, supported]
  );

  return { supported, voices, activeVoice, hasIndianVoice, isSpeaking, speak, stop };
}
