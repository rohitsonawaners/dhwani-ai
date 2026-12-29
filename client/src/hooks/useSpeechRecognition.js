import { useCallback, useEffect, useRef, useState } from 'react';

export function useSpeechRecognition({ onTranscript, onError, onStartSpeech, onPermissionDenied }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'processing'
  const recognitionRef = useRef(null);
  const statusRef = useRef('idle');
  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);
  const onStartSpeechRef = useRef(onStartSpeech);
  const onPermissionDeniedRef = useRef(onPermissionDenied);

  statusRef.current = status;
  onTranscriptRef.current = onTranscript;
  onErrorRef.current = onError;
  onStartSpeechRef.current = onStartSpeech;
  onPermissionDeniedRef.current = onPermissionDenied;

  const SpeechRec =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
  const supported = Boolean(SpeechRec);

  useEffect(() => {
    if (!SpeechRec) return undefined;

    const rec = new SpeechRec();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'hi-IN';

    rec.onstart = () => {
      setStatus('listening');
      onStartSpeechRef.current?.();
    };

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setStatus('processing');
        onTranscriptRef.current?.(transcript);
      }
    };

    rec.onerror = (event) => {
      const denied = event.error === 'not-allowed' || event.error === 'service-not-allowed';
      const msg =
        event.error === 'no-speech'
          ? 'No voice detected. Please try again.'
          : denied
            ? 'Microphone permission was denied. Enable it in browser settings to use voice input.'
            : event.error === 'audio-capture'
              ? 'No microphone found on this device.'
              : `Voice input error: ${event.error}`;
      if (denied) {
        onPermissionDeniedRef.current?.();
      }
      onErrorRef.current?.(msg);
      setStatus('idle');
    };

    rec.onend = () => {
      setStatus('idle');
    };

    recognitionRef.current = rec;
    return () => {
      rec.abort?.();
      recognitionRef.current = null;
    };
  }, [SpeechRec]);

  const start = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) {
      onErrorRef.current?.('Speech Recognition is not supported in this browser. Try Chrome or Edge.');
      return false;
    }
    if (statusRef.current === 'listening') return true;
    try {
      rec.start();
      return true;
    } catch {
      return false;
    }
  }, []);

  const stop = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec && statusRef.current === 'listening') {
      try {
        rec.stop();
      } catch {
        // Ignore stop race
      }
    }
    setStatus('idle');
  }, []);

  const toggle = useCallback(() => {
    if (!recognitionRef.current) {
      onErrorRef.current?.('Speech Recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    if (statusRef.current === 'listening') {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  return { supported, status, isListening: status === 'listening', start, stop, toggle };
}
