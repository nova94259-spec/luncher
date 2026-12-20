import { useEffect, useState } from 'react';
import { Language } from '../types';
import { translations } from '../i18n/translations';
import { playDtmfTone } from '../utils/audio';

interface PinModalProps {
  lang: Language;
  mode: 'verify' | 'change';
  title: string;
  subtitle: string;
  expectedPin: string;
  showHint?: boolean;
  onSuccess: (newPin: string) => void;
  onCancel: () => void;
}

const PIN_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PinModal({
  lang,
  mode,
  title,
  subtitle,
  expectedPin,
  showHint = true,
  onSuccess,
  onCancel,
}: PinModalProps) {
  const t = translations[lang];
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = (digit: string) => {
    if (entered.length >= 4) return;
    playDtmfTone(digit);
    setError(false);
    const next = entered + digit;
    setEntered(next);

    if (next.length === 4) {
      window.setTimeout(() => {
        if (mode === 'change') {
          onSuccess(next);
        } else if (next === expectedPin) {
          onSuccess(next);
        } else {
          setError(true);
          setEntered('');
        }
      }, 150);
    }
  };

  const handleBackspace = () => {
    setError(false);
    setEntered((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pinModalTitle"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-gutter-md"
    >
      <div className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-col items-center text-center gap-gutter-xs">
          <div className="w-[56px] h-[56px] rounded-full bg-warning-amber text-on-warning-amber flex items-center justify-center">
            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
              lock
            </span>
          </div>
          <h2
            id="pinModalTitle"
            className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
          >
            {title}
          </h2>
          <p className="font-body text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {subtitle}
          </p>
        </header>

        {/* 4-dot PIN indicator */}
        <div
          dir="ltr"
          className="flex items-center justify-center gap-gutter-md py-gutter-sm"
          aria-live="polite"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < entered.length;
            return (
              <div
                key={idx}
                className={`w-[24px] h-[24px] rounded-full border-2 transition-colors ${
                  error
                    ? 'border-end-red bg-end-red/20'
                    : filled
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary'
                    : 'border-light-outline dark:border-dark-outline bg-transparent'
                }`}
              />
            );
          })}
        </div>

        {error && (
          <p className="text-center font-label text-label-sm text-end-red">
            {t.pinWrongError}
          </p>
        )}

        {showHint && mode === 'verify' && (
          <p
            dir="ltr"
            className="text-center font-mono text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            {t.pinHint(expectedPin)}
          </p>
        )}

        {/* Numeric Keypad */}
        <div dir="ltr" className="grid grid-cols-3 gap-gutter-sm">
          {PIN_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleDigit(key)}
              className="min-h-[68px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm font-mono text-title-lg active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
            >
              {key}
            </button>
          ))}

          <button
            type="button"
            onClick={onCancel}
            className="min-h-[68px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm font-label text-label-sm active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            {t.cancelLabel}
          </button>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="min-h-[68px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm font-mono text-title-lg active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label={t.clearLabel}
            className="min-h-[68px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-center active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
              backspace
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
