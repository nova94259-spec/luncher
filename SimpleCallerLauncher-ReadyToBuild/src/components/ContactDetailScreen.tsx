import { Contact, Language } from '../types';
import { translations } from '../i18n/translations';
import { Avatar } from './Avatar';

interface ContactDetailScreenProps {
  lang: Language;
  contact: Contact;
  onBack: () => void;
  onCall: (contact: Contact) => void;
}

export function ContactDetailScreen({
  lang,
  contact,
  onBack,
  onCall,
}: ContactDetailScreenProps) {
  const t = translations[lang];
  const displayName = lang === 'fa' ? contact.nameFa : contact.nameEn;

  return (
    <div className="min-h-screen w-full md:max-w-2xl lg:max-w-4xl md:mx-auto bg-light-surface dark:bg-dark-surface px-page-margin py-gutter-lg flex flex-col justify-between gap-gutter-lg">
      {/* Small Back Button */}
      <header className="flex items-center justify-start">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[72px] px-gutter-lg py-gutter-sm rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-center gap-gutter-sm transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
        >
          <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
            {lang === 'fa' ? 'arrow_forward' : 'arrow_back'}
          </span>
          <span className="font-label text-label-lg whitespace-nowrap shrink-0">
            {t.backLabel}
          </span>
        </button>
      </header>

      {/* Huge Contact Photo & Extra-Large Name Centered */}
      <main className="flex flex-col items-center text-center gap-gutter-md">
        <Avatar
          src={contact.avatar}
          name={displayName}
          sizeClass="w-[168px] h-[168px]"
          borderClass="border-4 border-light-primary dark:border-dark-primary shadow-sm"
        />
        <h1 className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
          {displayName}
        </h1>
        <p
          dir="ltr"
          className="font-mono text-title-lg text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums"
        >
          {contact.phone}
        </p>
      </main>

      {/* Dominant Green Call Button */}
      <footer className="w-full max-w-md mx-auto pb-gutter-md">
        <button
          type="button"
          onClick={() => onCall(contact)}
          className="min-h-[120px] w-full px-gutter-xl py-gutter-lg rounded-lg bg-call-green text-on-call-green shadow-sm flex items-center justify-center gap-gutter-md transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
        >
          <span className="material-symbols-outlined text-[48px]" aria-hidden="true">
            call
          </span>
          <span className="font-display text-display-lg-mobile whitespace-nowrap shrink-0">
            {t.callLabel}
          </span>
        </button>
      </footer>
    </div>
  );
}
