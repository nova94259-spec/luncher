import { useEffect, useRef, useState } from 'react';
import { Contact, Language } from '../types';
import { translations } from '../i18n/translations';
import { playDtmfTone } from '../utils/audio';
import { Avatar } from './Avatar';
import { TopBar } from './TopBar';

interface KeypadScreenProps {
  lang: Language;
  darkMode: boolean;
  contacts: Contact[];
  onToggleDarkMode: () => void;
  onOpenAdmin: () => void;
  onOpenVoiceDial: () => void;
  onGoHome: () => void;
  onCallNumber: (dialed: string, matchedContact?: Contact) => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

function formatDialedDisplay(raw: string): string {
  const digitsOnly = raw.replace(/\s+/g, '');
  if (digitsOnly.length <= 4) return digitsOnly;
  if (digitsOnly.length <= 7) {
    return `${digitsOnly.slice(0, 4)} ${digitsOnly.slice(4)}`;
  }
  return `${digitsOnly.slice(0, 4)} ${digitsOnly.slice(4, 7)} ${digitsOnly.slice(7)}`;
}

export function KeypadScreen({
  lang,
  darkMode,
  contacts,
  onToggleDarkMode,
  onOpenAdmin,
  onOpenVoiceDial,
  onGoHome,
  onCallNumber,
}: KeypadScreenProps) {
  const t = translations[lang];
  const [digits, setDigits] = useState('');
  const [pulseDisplay, setPulseDisplay] = useState(false);
  const holdTimerRef = useRef<number | null>(null);

  const matchedContact = digits.length >= 3
    ? contacts.find((c) => c.phone.replace(/\s+/g, '') === digits)
    : undefined;

  const appendKey = (key: string) => {
    playDtmfTone(key);
    setDigits((prev) => (prev.length < 15 ? prev + key : prev));
  };

  const handleBackspace = () => {
    setDigits((prev) => prev.slice(0, -1));
  };

  const handleClearStart = () => {
    holdTimerRef.current = window.setTimeout(() => {
      setDigits('');
    }, 550);
  };

  const handleClearEnd = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleCall = () => {
    if (!digits.trim()) {
      setPulseDisplay(true);
      window.setTimeout(() => setPulseDisplay(false), 500);
      return;
    }
    onCallNumber(formatDialedDisplay(digits), matchedContact);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (KEYS.includes(e.key)) {
        e.preventDefault();
        appendKey(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter' && digits.trim()) {
        e.preventDefault();
        handleCall();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="min-h-screen w-full md:max-w-2xl lg:max-w-5xl md:mx-auto bg-light-surface dark:bg-dark-surface flex flex-col justify-between">
      <TopBar
        lang={lang}
        darkMode={darkMode}
        onToggleDarkMode={onToggleDarkMode}
        onOpenAdmin={onOpenAdmin}
      />

      <main className="flex-1 px-page-margin py-gutter-md flex flex-col justify-between gap-gutter-md">
        {/* Obvious Tab Switcher */}
        <nav
          aria-label={t.callingModeAria}
          className="p-gutter-xs rounded-lg bg-light-surface-container dark:bg-dark-surface-container grid grid-cols-2 gap-gutter-xs"
        >
          <button
            type="button"
            onClick={onGoHome}
            className="min-h-[68px] rounded-md bg-transparent text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-gutter-sm transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <span className="material-symbols-outlined text-[32px] shrink-0" aria-hidden="true">
              contacts
            </span>
            <span className="font-label text-label-lg whitespace-nowrap shrink-0">
              {t.contactsTab}
            </span>
          </button>
          <button
            type="button"
            aria-current="page"
            className="min-h-[68px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm flex items-center justify-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <span className="material-symbols-outlined text-[32px] shrink-0" aria-hidden="true">
              dialpad
            </span>
            <span className="font-label text-label-lg whitespace-nowrap shrink-0">
              {t.keypadTab}
            </span>
          </button>
        </nav>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-xl items-center">
          {/* Giant Number Display + Voice Dial + Matched Contact Preview */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-md w-full">
            <div
              className={`min-h-[84px] lg:min-h-[120px] p-gutter-xs ps-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border flex items-center justify-between gap-gutter-sm transition-colors ${
                pulseDisplay
                  ? 'border-warning-amber ring-4 ring-warning-amber'
                  : 'border-light-surface-container-high dark:border-dark-surface-container-high'
              }`}
            >
              <div className="flex-1 min-w-0 flex items-center justify-center">
                {digits ? (
                  <output
                    dir="ltr"
                    className="font-mono text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums tracking-wider truncate"
                  >
                    {formatDialedDisplay(digits)}
                  </output>
                ) : (
                  <span className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {t.enterNumberPrompt}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenVoiceDial}
                aria-label={t.voiceAria}
                title={t.voiceDialButtonLabel}
                className="min-h-[60px] min-w-[60px] px-gutter-sm rounded-md bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary flex items-center justify-center gap-gutter-xs shrink-0 active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
              >
                <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                  mic
                </span>
              </button>
            </div>

            {matchedContact && (
              <div className="p-gutter-md rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center gap-gutter-md">
                <Avatar
                  src={matchedContact.avatar}
                  name={lang === 'fa' ? matchedContact.nameFa : matchedContact.nameEn}
                  sizeClass="w-[56px] h-[56px]"
                />
                <span className="font-headline text-title-lg truncate">
                  {lang === 'fa' ? matchedContact.nameFa : matchedContact.nameEn}
                </span>
              </div>
            )}
          </div>

          {/* 3x4 Extra-Large Keypad + Clear & Call */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-md w-full">
            <div
              dir="ltr"
              className="grid grid-cols-3 gap-gutter-sm"
              role="group"
              aria-label={t.keypadAria}
            >
              {KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => appendKey(key)}
                  className="min-h-[76px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm font-mono text-headline-lg-mobile active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
                >
                  {key}
                </button>
              ))}
            </div>

            {/* Clear + Green Call Button */}
            <div className="grid grid-cols-3 gap-gutter-sm pb-gutter-sm">
              <button
                type="button"
                onClick={handleBackspace}
                onMouseDown={handleClearStart}
                onMouseUp={handleClearEnd}
                onMouseLeave={handleClearEnd}
                onTouchStart={handleClearStart}
                onTouchEnd={handleClearEnd}
                className="min-h-[84px] px-gutter-sm rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex flex-col items-center justify-center gap-gutter-xs active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
              >
                <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
                  backspace
                </span>
                <span className="font-label text-label-sm whitespace-nowrap shrink-0">
                  {t.clearLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCall}
                className="col-span-2 min-h-[84px] px-gutter-lg rounded-lg bg-call-green text-on-call-green shadow-sm flex items-center justify-center gap-gutter-md active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
              >
                <span className="material-symbols-outlined text-[44px]" aria-hidden="true">
                  call
                </span>
                <span className="font-headline text-headline-lg-mobile whitespace-nowrap shrink-0">
                  {t.callLabel}
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
