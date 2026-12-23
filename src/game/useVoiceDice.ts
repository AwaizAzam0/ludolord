import { useEffect, useRef, useState } from 'react';
import { parseSpokenDiceValue } from './voiceDice';

export type VoiceStatus = 'off' | 'listening' | 'unsupported' | 'denied' | 'error';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface UseVoiceDiceOptions {
  enabled: boolean;
  canAcceptRoll: boolean;
  onHeardNumber: (value: number, transcript: string) => void;
}

export function useVoiceDice({
  enabled,
  canAcceptRoll,
  onHeardNumber,
}: UseVoiceDiceOptions) {
  const [supported, setSupported] = useState<boolean>(() => getSpeechRecognitionCtor() !== null);
  const [status, setStatus] = useState<VoiceStatus>('off');
  const [lastHeard, setLastHeard] = useState<{ value: number; text: string } | null>(null);

  const canAcceptRef = useRef(canAcceptRoll);
  const onHeardRef = useRef(onHeardNumber);
  const enabledRef = useRef(enabled);
  const lastTriggerAtRef = useRef<number>(0);
  const consumedTranscriptByIndexRef = useRef<Map<number, string>>(new Map());
  const heardClearTimerRef = useRef<number | null>(null);

  canAcceptRef.current = canAcceptRoll;
  onHeardRef.current = onHeardNumber;
  enabledRef.current = enabled;

  useEffect(() => {
    const Ctor = getSpeechRecognitionCtor();
    setSupported(Ctor !== null);

    if (!enabled) {
      setStatus('off');
      return;
    }

    if (!Ctor) {
      setStatus('unsupported');
      return;
    }

    let disposed = false;
    let blockedByPermission = false;
    let restartTimer: number | null = null;
    let recognition: SpeechRecognitionLike | null = null;

    const clearRestart = () => {
      if (restartTimer !== null) {
        window.clearTimeout(restartTimer);
        restartTimer = null;
      }
    };

    const startRecognition = () => {
      if (disposed || !enabledRef.current || blockedByPermission) return;

      try {
        consumedTranscriptByIndexRef.current.clear();
        const rec = new Ctor();
        recognition = rec;
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        rec.maxAlternatives = 3;

        rec.onstart = () => {
          if (!disposed) setStatus('listening');
        };

        rec.onresult = (event) => {
          if (disposed || !canAcceptRef.current) return;

          const startIdx = Math.max(0, event.resultIndex);
          for (let i = event.results.length - 1; i >= startIdx; i--) {
            const result = event.results[i];
            if (!result) continue;

            for (let alt = 0; alt < result.length; alt++) {
              const rawTranscript = result[alt]?.transcript ?? '';
              const normalized = rawTranscript.trim().toLowerCase();
              if (!normalized) continue;
              if (consumedTranscriptByIndexRef.current.get(i) === normalized) {
                continue;
              }

              const parsed = parseSpokenDiceValue(normalized);
              if (parsed !== null) {
                const now = Date.now();
                consumedTranscriptByIndexRef.current.set(i, normalized);
                if (now - lastTriggerAtRef.current < 850) {
                  return;
                }
                lastTriggerAtRef.current = now;
                setLastHeard({ value: parsed, text: rawTranscript.trim() });
                if (heardClearTimerRef.current !== null) {
                  window.clearTimeout(heardClearTimerRef.current);
                }
                heardClearTimerRef.current = window.setTimeout(() => {
                  setLastHeard(null);
                }, 2200);
                onHeardRef.current(parsed, rawTranscript.trim());
                return;
              }
            }
          }
        };

        rec.onerror = (event) => {
          if (disposed) return;
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            blockedByPermission = true;
            setStatus('denied');
          } else if (event.error === 'audio-capture') {
            blockedByPermission = true;
            setStatus('error');
          }
        };

        rec.onend = () => {
          if (disposed || !enabledRef.current || blockedByPermission) return;
          clearRestart();
          restartTimer = window.setTimeout(() => {
            startRecognition();
          }, 260);
        };

        rec.start();
      } catch {
        if (!disposed) setStatus('error');
      }
    };

    startRecognition();

    return () => {
      disposed = true;
      clearRestart();
      if (heardClearTimerRef.current !== null) {
        window.clearTimeout(heardClearTimerRef.current);
        heardClearTimerRef.current = null;
      }
      if (recognition) {
        recognition.onstart = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        try {
          recognition.stop();
        } catch {
          try {
            recognition.abort();
          } catch {
            // Ignore cleanup errors
          }
        }
      }
    };
  }, [enabled]);

  return {
    supported,
    status,
    lastHeard,
  };
}
