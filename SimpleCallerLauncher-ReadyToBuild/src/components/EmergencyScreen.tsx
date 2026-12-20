import { useState } from 'react';
import { Contact, Language } from '../types';
import { translations } from '../i18n/translations';
import { Avatar } from './Avatar';
import { PinModal } from './PinModal';

interface EmergencyScreenProps {
  lang: Language;
  contacts: Contact[];
  adminPin: string;
  onCallContact: (contact: Contact) => void;
  onCallEmergencyServices: () => void;
  onExitEmergency: () => void;
}

export function EmergencyScreen({
  lang,
  contacts,
  adminPin,
  onCallContact,
  onCallEmergencyServices,
  onExitEmergency,
}: EmergencyScreenProps) {
  const t = translations[lang];
  const [showPinPrompt, setShowPinPrompt] = useState(false);

  // Up to 3 pre-set emergency contacts, prioritizing Dr. Rezaei first if present
  const emergencyContacts = contacts
    .filter((c) => c.isEmergency)
    .sort((a, b) => {
      if (a.id === 'dr-rezaei') return -1;
      if (b.id === 'dr-rezaei') return 1;
      return 0;
    })
    .slice(0, 3);

  return (
    <div className="min-h-screen w-full md:max-w-2xl lg:max-w-5xl md:mx-auto bg-light-surface dark:bg-dark-surface flex flex-col justify-between">
      {/* Minimal Airy Header: Emergency Title + Small Fixed 112 / 911 Button */}
      <header className="px-page-margin pt-gutter-lg pb-gutter-md bg-light-surface dark:bg-dark-surface border-b border-light-surface-container-high dark:border-dark-surface-container-high flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span
            className="material-symbols-outlined text-[36px] text-end-red shrink-0"
            aria-hidden="true"
          >
            emergency
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-end-red whitespace-nowrap shrink-0">
            {t.emergencyTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={onCallEmergencyServices}
          className="min-h-[56px] px-gutter-md rounded-full bg-end-red text-on-end-red font-mono text-label-lg tabular-nums shadow-sm flex items-center justify-center shrink-0 active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber whitespace-nowrap"
        >
          <span dir="ltr">{t.emergencyServicesNumber}</span>
        </button>
      </header>

      {/* Up to 3 Pre-set Emergency Contacts */}
      <main className="flex-1 px-page-margin py-gutter-md grid grid-cols-1 lg:grid-cols-3 gap-gutter-md content-start">
        {emergencyContacts.map((contact) => {
          const displayName = lang === 'fa' ? contact.nameFa : contact.nameEn;
          const shortName = displayName.replace(/\s*\(.*?\)\s*/g, '').trim();
          const relation = lang === 'fa' ? contact.relationFa : contact.relationEn;
          const subtitle =
            contact.id === 'dr-rezaei' && relation ? relation : contact.phone;
          const isPhoneSubtitle = !(contact.id === 'dr-rezaei' && relation);
          const buttonText =
            lang === 'fa'
              ? contact.id === 'dr-rezaei'
                ? 'تماس با دکتر'
                : `تماس با ${shortName}`
              : `Call ${shortName}`;

          return (
            <article
              key={contact.id}
              className="p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex flex-col justify-between gap-gutter-md"
            >
              <header className="flex items-center gap-gutter-md">
                <Avatar
                  src={contact.avatar}
                  name={displayName}
                  sizeClass="w-[68px] h-[68px]"
                  borderClass="border-2 border-end-red"
                />
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                    {displayName}
                  </h2>
                  <p
                    dir={isPhoneSubtitle ? 'ltr' : undefined}
                    className={`${
                      isPhoneSubtitle
                        ? `font-mono tabular-nums whitespace-nowrap ${
                            lang === 'fa' ? 'text-right' : 'text-left'
                          }`
                        : 'font-body'
                    } text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted`}
                  >
                    {subtitle}
                  </p>
                </div>
              </header>

              <footer>
                <button
                  type="button"
                  onClick={() => onCallContact(contact)}
                  className="min-h-[76px] w-full px-gutter-lg rounded-lg bg-call-green text-on-call-green shadow-sm flex items-center justify-center gap-gutter-md active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
                >
                  <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                    call
                  </span>
                  <span className="font-title text-title-lg whitespace-nowrap shrink-0">
                    {buttonText}
                  </span>
                </button>
              </footer>
            </article>
          );
        })}
      </main>

      {/* PIN-Protected Exit Button */}
      <footer className="px-page-margin py-gutter-md bg-light-surface dark:bg-dark-surface border-t border-light-surface-container-high dark:border-dark-surface-container-high">
        <button
          type="button"
          onClick={() => setShowPinPrompt(true)}
          className="min-h-[80px] w-full max-w-md mx-auto px-gutter-lg rounded-lg bg-warning-amber text-on-warning-amber shadow-sm flex items-center justify-center gap-gutter-md active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-light-primary"
        >
          <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
            lock
          </span>
          <span className="font-title text-title-lg whitespace-nowrap shrink-0">
            {t.exitWithAdminPin}
          </span>
        </button>
      </footer>

      {showPinPrompt && (
        <PinModal
          lang={lang}
          mode="verify"
          title={t.pinModalExitTitle}
          subtitle={t.pinModalSubtitle}
          expectedPin={adminPin}
          onSuccess={() => {
            setShowPinPrompt(false);
            onExitEmergency();
          }}
          onCancel={() => setShowPinPrompt(false)}
        />
      )}
    </div>
  );
}
