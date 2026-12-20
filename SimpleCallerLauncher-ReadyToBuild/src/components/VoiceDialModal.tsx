import { useCallback, useEffect, useRef, useState } from 'react';
import { Contact, Language } from '../types';
import { translations } from '../i18n/translations';
import {
  VoiceMatchResult,
  parseVoiceDialCommand,
  speakHandsFreeAnnouncement,
} from '../utils/voiceDialing';
import { Avatar } from './Avatar';

interface VoiceDialModalProps {
  lang: Language;
  contacts: Contact[];
  onCallContact: (contact: Contact) => void;
  onCallNumber: (formattedPhone: string) => void;
  onCallEmergencyServices: () => void;
  onClose: () => void;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type VoiceModalPhase = 'listening' | 'confirming' | 'no-match' | 'fallback';

export function VoiceDialModal({
  lang,
  contacts,
  onCallContact,
  onCallNumber,
  onCallEmergencyServices,
  onClose,
}: VoiceDialModalProps) {
  const t = translations[lang];
  const [phase, setPhase] = useState<VoiceModalPhase>('listening');
  const [transcript, setTranscript] = useState('');
  const [match, setMatch] = useState<VoiceMatchResult | null>(null);
  const [countdown, setCountdown] = useState(2);
  const [fallbackInput, setFallbackInput] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const resolvedRef = useRef(false);

  const executeMatchCall = useCallback(
    (result: VoiceMatchResult) => {
      if (result.type === 'contact') {
        onCallContact(result.contact);
      } else if (result.type === 'number') {
        onCallNumber(result.formattedPhone);
      } else if (result.type === 'emergency') {
        onCallEmergencyServices();
      }
    },
    [onCallContact, onCallEmergencyServices, onCallNumber]
  );

  const evaluateTranscript = useCallback(
    (spokenText: string) => {
      const result = parseVoiceDialCommand(spokenText, contacts);
      setMatch(result);
      setTranscript(spokenText);

      if (result.type === 'none') {
        setPhase('no-match');
        return;
      }

      setPhase('confirming');
      setCountdown(2);

      if (result.type === 'contact') {
        const contactName =
          lang === 'fa' ? result.contact.nameFa : result.contact.nameEn;
        speakHandsFreeAnnouncement(
          `${t.voiceDialAnnouncementPrefix}${contactName}`,
          lang
        );
      } else if (result.type === 'number') {
        speakHandsFreeAnnouncement(
          `${t.voiceDialAnnouncementPrefix}${result.rawDigits.split('').join(' ')}`,
          lang
        );
      } else if (result.type === 'emergency') {
        speakHandsFreeAnnouncement(t.emergencyServicesLabel, lang);
      }
    },
    [contacts, lang, t.emergencyServicesLabel, t.voiceDialAnnouncementPrefix]
  );

  const startListening = useCallback(() => {
    resolvedRef.current = false;
    setTranscript('');
    setMatch(null);

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setPhase('fallback');
      return;
    }

    try {
      recognitionRef.current?.stop();
      const rec = new SpeechRec();
      rec.lang = lang === 'fa' ? 'fa-IR' : 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;
      setPhase('listening');

      rec.onresult = (event) => {
        let combined = '';
        let isFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          combined += res[0]?.transcript ?? '';
          if (res.isFinal) {
            isFinal = true;
          }
        }
        const cleaned = combined.trim();
        setTranscript(cleaned);

        if (isFinal && cleaned && !resolvedRef.current) {
          resolvedRef.current = true;
          try {
            rec.stop();
          } catch {
            // ignore
          }
          evaluateTranscript(cleaned);
        }
      };

      rec.onerror = () => {
        if (!resolvedRef.current) {
          setPhase('fallback');
        }
      };

      rec.onend = () => {
        if (!resolvedRef.current) {
          setPhase((prev) => {
            if (prev === 'listening') {
              return 'no-match';
            }
            return prev;
          });
        }
      };

      rec.start();
    } catch {
      setPhase('fallback');
    }
  }, [evaluateTranscript, lang]);

  // Start listening on mount, stop on unmount
  useEffect(() => {
    startListening();
    return () => {
      try {
        recognitionRef.current?.stop();
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore
      }
    };
  }, [startListening]);

  // Hands-free auto-dial countdown when matched
  useEffect(() => {
    if (phase !== 'confirming' || !match || match.type === 'none') return;

    if (countdown <= 0) {
      executeMatchCall(match);
      return;
    }

    const timer = window.setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [phase, countdown, match, executeMatchCall]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleFallbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fallbackInput.trim()) return;
    resolvedRef.current = true;
    evaluateTranscript(fallbackInput.trim());
  };

  const quickExamples =
    lang === 'fa'
      ? ['تماس با مریم', 'دکتر رضایی', '0912 888 1234', 'اورژانس']
      : ['Call Maryam', 'Dr. Rezaei', '0912 888 1234', 'Emergency'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voiceDialTitle"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-gutter-md"
    >
      <div className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm">
          <h2
            id="voiceDialTitle"
            className="font-headline text-title-lg text-light-primary dark:text-dark-primary"
          >
            {t.voiceDialTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeLabel}
            className="min-h-[48px] min-w-[48px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface flex items-center justify-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        {/* Listening State */}
        {phase === 'listening' && (
          <div className="flex flex-col items-center text-center gap-gutter-md py-gutter-sm">
            <div className="w-[96px] h-[96px] rounded-full bg-warning-amber text-on-warning-amber flex items-center justify-center shadow-md ring-8 ring-warning-amber/25">
              <span className="material-symbols-outlined text-[48px]" aria-hidden="true">
                mic
              </span>
            </div>

            <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {t.voiceListening}
            </p>
            <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.voiceDialPrompt}
            </p>

            <div className="w-full min-h-[64px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high flex items-center justify-center">
              <span className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface">
                {transcript || t.voiceDialExamples}
              </span>
            </div>

            <div className="w-full grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => setPhase('fallback')}
                className="min-h-[60px] px-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high font-label text-label-sm active:scale-95 transition-transform"
              >
                {t.voiceDialTestSubmit}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[60px] px-gutter-md rounded-lg bg-end-red text-on-end-red font-label text-label-lg active:scale-95 transition-transform"
              >
                {t.cancelLabel}
              </button>
            </div>
          </div>
        )}

        {/* Matched & Auto-Dial Countdown State */}
        {phase === 'confirming' && match && match.type !== 'none' && (
          <div className="flex flex-col items-center text-center gap-gutter-md py-gutter-sm">
            {match.type === 'contact' && (
              <>
                <Avatar
                  src={match.contact.avatar}
                  name={lang === 'fa' ? match.contact.nameFa : match.contact.nameEn}
                  sizeClass="w-[104px] h-[104px]"
                  borderClass="border-4 border-call-green"
                />
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {lang === 'fa' ? match.contact.nameFa : match.contact.nameEn}
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums"
                  >
                    {match.contact.phone}
                  </span>
                </div>
              </>
            )}

            {match.type === 'number' && (
              <>
                <div className="w-[88px] h-[88px] rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[44px]" aria-hidden="true">
                    dialpad
                  </span>
                </div>
                <span
                  dir="ltr"
                  className="font-mono text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums"
                >
                  {match.formattedPhone}
                </span>
              </>
            )}

            {match.type === 'emergency' && (
              <>
                <div className="w-[88px] h-[88px] rounded-full bg-end-red text-on-end-red flex items-center justify-center">
                  <span className="material-symbols-outlined text-[44px]" aria-hidden="true">
                    emergency
                  </span>
                </div>
                <span className="font-headline text-title-lg text-end-red">
                  {t.emergencyServicesLabel} (112 / 911)
                </span>
              </>
            )}

            <p className="font-label text-label-lg text-call-green">
              {t.voiceDialCallingIn(Math.max(1, countdown))}
            </p>

            <div className="w-full flex flex-col gap-gutter-sm">
              <button
                type="button"
                onClick={() => executeMatchCall(match)}
                className="min-h-[76px] w-full px-gutter-lg rounded-lg bg-call-green text-on-call-green shadow-sm flex items-center justify-center gap-gutter-sm font-title text-title-lg active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
              >
                <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
                  call
                </span>
                <span>{t.voiceDialCallNow}</span>
              </button>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={startListening}
                  className="min-h-[60px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high font-label text-label-sm active:scale-95 transition-transform"
                >
                  {t.voiceDialTryAgain}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[60px] rounded-lg bg-end-red text-on-end-red font-label text-label-sm active:scale-95 transition-transform"
                >
                  {t.cancelLabel}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* No Match State */}
        {phase === 'no-match' && (
          <div className="flex flex-col items-center text-center gap-gutter-md py-gutter-sm">
            <div className="w-[80px] h-[80px] rounded-full bg-light-surface-container dark:bg-dark-surface-container text-end-red flex items-center justify-center">
              <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                mic_off
              </span>
            </div>
            {transcript && (
              <p className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface">
                “{transcript}”
              </p>
            )}
            <p className="font-label text-label-sm text-end-red">{t.voiceDialNoMatch}</p>
            <p className="font-body text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.voiceDialExamples}
            </p>
            <div className="w-full grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={startListening}
                className="min-h-[68px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg active:scale-95 transition-transform"
              >
                {t.voiceDialTryAgain}
              </button>
              <button
                type="button"
                onClick={() => setPhase('fallback')}
                className="min-h-[68px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high font-label text-label-sm active:scale-95 transition-transform"
              >
                {t.voiceDialTestSubmit}
              </button>
            </div>
          </div>
        )}

        {/* Fallback Command Input when SpeechRecognition is blocked/unsupported */}
        {phase === 'fallback' && (
          <form onSubmit={handleFallbackSubmit} className="flex flex-col gap-gutter-md">
            <p className="font-body text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.voiceDialFallbackNotice}
            </p>
            <input
              type="text"
              autoFocus
              value={fallbackInput}
              onChange={(e) => setFallbackInput(e.target.value)}
              placeholder={t.voiceDialFallbackPlaceholder}
              className="min-h-[64px] px-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high font-body text-body-lg text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-4 focus:ring-warning-amber"
            />
            <div className="grid grid-cols-2 gap-gutter-sm">
              {quickExamples.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    resolvedRef.current = true;
                    evaluateTranscript(sample);
                  }}
                  className="min-h-[52px] px-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high font-label text-label-sm text-light-on-surface dark:text-dark-on-surface active:scale-95 transition-transform"
                >
                  {sample}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="submit"
                className="min-h-[64px] rounded-lg bg-call-green text-on-call-green font-title text-title-lg active:scale-95 transition-transform"
              >
                {t.voiceDialTestSubmit}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[64px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg active:scale-95 transition-transform"
              >
                {t.cancelLabel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
