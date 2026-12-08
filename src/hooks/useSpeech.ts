import {useCallback, useEffect, useRef, useState} from 'react';

// Minimal Web Speech API types so TypeScript stays clean across browsers
interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly [index: number]: {readonly transcript: string};
}

interface SpeechRecognitionEventLike extends Event {
  readonly results: {
    readonly length: number;
    readonly [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

// Browser voice input (SpeechRecognition) for the teacher's topic
export function useVoiceInput(onTranscript: (text: string) => void) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  useEffect(() => {
    setIsSupported(Boolean(getSpeechRecognitionCtor()));
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    setVoiceError(null);

    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('Voice input is not supported on this browser.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-GB';
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const chunks: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const phrase = event.results[i]?.[0]?.transcript;
          if (phrase) chunks.push(phrase.trim());
        }
        const combined = chunks.join(' ').trim();
        if (combined) {
          onTranscriptRef.current(combined);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError('Microphone access was blocked. Please type your topic instead.');
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setVoiceError('Could not hear clearly. Please try again or type your topic.');
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setVoiceError('Could not start voice input. Please type your topic.');
      setIsListening(false);
    }
  }, [isListening, stopListening]);

  return {
    isSupported,
    isListening,
    voiceError,
    toggleListening,
    stopListening,
  };
}

// Browser speech synthesis (Read aloud) for lesson plans
export function useReadAloud() {
  const [isSupported, setIsSupported] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    setIsSupported(
      typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        typeof SpeechSynthesisUtterance !== 'undefined',
    );
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const toggleSpeak = useCallback(
    (id: string, rawText: string) => {
      if (!isSupported) return;

      if (speakingId === id) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();
      // Strip basic markdown asterisks so speech sounds natural
      const cleanText = rawText.replace(/\*\*/g, '').replace(/^#+\s*/gm, '');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'en-GB';
      utterance.rate = 0.96;

      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, speakingId, stop],
  );

  return {
    isSupported,
    speakingId,
    toggleSpeak,
    stop,
  };
}
