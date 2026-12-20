import { useState } from 'react';
import { Contact, Language } from '../types';
import { translations } from '../i18n/translations';
import { normalizeDigits } from '../utils/voiceDialing';
import { Avatar } from './Avatar';
import { TopBar } from './TopBar';

interface HomeScreenProps {
  lang: Language;
  darkMode: boolean;
  contacts: Contact[];
  onToggleDarkMode: () => void;
  onOpenAdmin: () => void;
  onOpenVoiceDial: () => void;
  onGoKeypad: () => void;
  onGoEmergency: () => void;
  onSelectContact: (contact: Contact) => void;
}

export function HomeScreen({
  lang,
  darkMode,
  contacts,
  onToggleDarkMode,
  onOpenAdmin,
  onOpenVoiceDial,
  onGoKeypad,
  onGoEmergency,
  onSelectContact,
}: HomeScreenProps) {
  const t = translations[lang];
  const [query, setQuery] = useState('');

  const normalizedQuery = normalizeDigits(query.trim().toLowerCase());
  const filteredContacts = contacts.filter((c) => {
    if (!normalizedQuery) return true;
    const name = (lang === 'fa' ? c.nameFa : c.nameEn).toLowerCase();
    const altName = (lang === 'fa' ? c.nameEn : c.nameFa).toLowerCase();
    const digits = normalizeDigits(c.phone).replace(/\s+/g, '');
    const queryDigits = normalizedQuery.replace(/\s+/g, '');
    return (
      name.includes(normalizedQuery) ||
      altName.includes(normalizedQuery) ||
      digits.includes(queryDigits)
    );
  });

  return (
    <div className="min-h-screen w-full md:max-w-2xl lg:max-w-5xl md:mx-auto bg-light-surface dark:bg-dark-surface flex flex-col">
      <TopBar
        lang={lang}
        darkMode={darkMode}
        onToggleDarkMode={onToggleDarkMode}
        onOpenAdmin={onOpenAdmin}
      />

      <main className="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
        {/* Search Field with Hands-Free Voice Dial Trigger */}
        <div className="min-h-[72px] p-gutter-xs ps-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center gap-gutter-sm focus-within:ring-4 focus-within:ring-warning-amber">
          <span
            className="material-symbols-outlined text-[36px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t.searchAria}
            placeholder={t.searchPlaceholder}
            className="w-full min-w-0 bg-transparent border-none font-body text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:outline-none focus:ring-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.clearSearch}
              className="min-h-[48px] min-w-[48px] rounded-md text-light-on-surface-muted dark:text-dark-on-surface-muted flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
            >
              <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                close
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenVoiceDial}
            aria-label={t.voiceAria}
            className="min-h-[60px] min-w-[76px] px-gutter-md rounded-md bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary flex items-center justify-center gap-gutter-xs shrink-0 transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <span className="material-symbols-outlined text-[32px] shrink-0" aria-hidden="true">
              mic
            </span>
            <span className="font-label text-label-sm whitespace-nowrap shrink-0">
              {t.voiceLabel}
            </span>
          </button>
        </div>

        {/* Obvious Tab Switcher: Contacts vs Keypad */}
        <nav
          aria-label={t.callingModeAria}
          className="p-gutter-xs rounded-lg bg-light-surface-container dark:bg-dark-surface-container grid grid-cols-2 gap-gutter-xs"
        >
          <button
            type="button"
            aria-current="page"
            className="min-h-[68px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm flex items-center justify-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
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
            onClick={onGoKeypad}
            className="min-h-[68px] rounded-md bg-transparent text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-gutter-sm transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <span className="material-symbols-outlined text-[32px] shrink-0" aria-hidden="true">
              dialpad
            </span>
            <span className="font-label text-label-lg whitespace-nowrap shrink-0">
              {t.keypadTab}
            </span>
          </button>
        </nav>

        {/* Contact List */}
        {filteredContacts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-gutter-md py-gutter-xl text-center">
            <span
              className="material-symbols-outlined text-[56px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
              aria-hidden="true"
            >
              person_search
            </span>
            <p className="font-title text-title-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.noContactsFound}
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="min-h-[56px] px-gutter-lg rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg active:scale-95 transition-transform duration-tap-feedback"
            >
              {t.clearSearch}
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-sm lg:gap-gutter-md">
            {filteredContacts.map((contact) => {
              const displayName = lang === 'fa' ? contact.nameFa : contact.nameEn;
              return (
                <li key={contact.id}>
                  <button
                    type="button"
                    onClick={() => onSelectContact(contact)}
                    className="w-full min-h-[92px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center gap-gutter-md text-start transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
                  >
                    <Avatar
                      src={contact.avatar}
                      name={displayName}
                      sizeClass="w-[68px] h-[68px]"
                    />
                    <div className="flex flex-col gap-gutter-xs min-w-0 flex-1">
                      <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                        {displayName}
                      </span>
                      <span
                        dir="ltr"
                        className={`font-mono text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap ${
                          lang === 'fa' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {contact.phone}
                      </span>
                    </div>
                    <span
                      className="material-symbols-outlined text-[36px] text-light-primary dark:text-dark-primary shrink-0"
                      aria-hidden="true"
                    >
                      {lang === 'fa' ? 'chevron_left' : 'chevron_right'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {/* Bottom Bar: 2 Huge Buttons */}
      <footer className="px-page-margin py-gutter-md bg-light-surface dark:bg-dark-surface border-t border-light-surface-container-high dark:border-dark-surface-container-high grid grid-cols-2 gap-gutter-md">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="min-h-[88px] px-gutter-sm rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm flex flex-col items-center justify-center gap-gutter-xs transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
        >
          <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
            contacts
          </span>
          <span className="font-label text-label-lg whitespace-nowrap shrink-0">
            {t.contactsTab}
          </span>
        </button>

        <button
          type="button"
          onClick={onGoEmergency}
          className="min-h-[88px] px-gutter-sm rounded-lg bg-end-red text-on-end-red shadow-sm flex flex-col items-center justify-center gap-gutter-xs transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
        >
          <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
            emergency
          </span>
          <span className="font-label text-label-lg whitespace-nowrap shrink-0">
            {t.emergencyTab}
          </span>
        </button>
      </footer>
    </div>
  );
}
