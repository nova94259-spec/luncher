import { useEffect, useState } from 'react';
import { Language } from '../types';
import { translations } from '../i18n/translations';

interface TopBarProps {
  lang: Language;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenAdmin: () => void;
}

function formatTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function TopBar({
  lang,
  darkMode,
  onToggleDarkMode,
  onOpenAdmin,
}: TopBarProps) {
  const t = translations[lang];
  const [timeStr, setTimeStr] = useState(formatTime);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeStr(formatTime());
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="px-page-margin pt-gutter-lg pb-gutter-md bg-light-surface dark:bg-dark-surface border-b border-light-surface-container-high dark:border-dark-surface-container-high flex items-center justify-between gap-gutter-sm">
      <h1 className="font-headline text-[24px] leading-[32px] font-bold sm:text-headline-lg-mobile text-light-primary dark:text-dark-primary whitespace-nowrap shrink-0">
        {t.appName}
      </h1>

      <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? t.lightModeLabel : t.darkModeLabel}
          title={darkMode ? t.lightModeLabel : t.darkModeLabel}
          className="min-h-[44px] min-w-[44px] sm:min-h-[48px] sm:min-w-[48px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface flex items-center justify-center transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
        >
          <span className="material-symbols-outlined text-[24px] sm:text-[26px]" aria-hidden="true">
            {darkMode ? 'light_mode' : 'dark_mode'}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAdmin}
          aria-label={t.adminSettingsAria}
          title={t.adminSettingsAria}
          className="min-h-[44px] min-w-[44px] sm:min-h-[48px] sm:min-w-[48px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high text-light-primary dark:text-dark-primary flex items-center justify-center transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
        >
          <span className="material-symbols-outlined text-[24px] sm:text-[26px]" aria-hidden="true">
            admin_panel_settings
          </span>
        </button>

        <time
          dir="ltr"
          className="px-gutter-sm sm:px-gutter-md py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container font-mono text-[20px] leading-[28px] font-bold sm:text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums whitespace-nowrap shrink-0"
        >
          {timeStr}
        </time>
      </div>
    </header>
  );
}
