import { useEffect, useState } from 'react';
import { Contact, FontScale, Language } from '../types';
import { translations } from '../i18n/translations';
import {
  isAndroidApp,
  isDefaultDialer,
  isDefaultLauncher,
  requestDefaultDialer,
  requestDefaultLauncher,
  toggleFullscreenKiosk,
} from '../utils/androidBridge';
import { Avatar } from './Avatar';
import { PinModal } from './PinModal';

interface AdminSettingsScreenProps {
  lang: Language;
  fontScale: FontScale;
  contacts: Contact[];
  adminPin: string;
  onSaveContact: (contact: Contact) => void;
  onDeleteContact: (contactId: string) => void;
  onChangePin: (newPin: string) => void;
  onCycleFontScale: () => void;
  onToggleLanguage: () => void;
  onBackHome: () => void;
}

export function AdminSettingsScreen({
  lang,
  fontScale,
  contacts,
  adminPin,
  onSaveContact,
  onDeleteContact,
  onChangePin,
  onCycleFontScale,
  onToggleLanguage,
  onBackHome,
}: AdminSettingsScreenProps) {
  const t = translations[lang];
  const [showPinChanger, setShowPinChanger] = useState(false);
  const [showContactsManager, setShowContactsManager] = useState(false);
  const [showLauncherSetup, setShowLauncherSetup] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [androidDefault, setAndroidDefault] = useState<boolean>(() => isDefaultLauncher());
  const [androidDialer, setAndroidDialer] = useState<boolean>(() => isDefaultDialer());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const inAndroidApk = isAndroidApp();

  useEffect(() => {
    const onLauncherChange = (e: Event) => {
      const detail = (e as CustomEvent<{ isDefault?: boolean; isDialer?: boolean }>).detail;
      if (typeof detail?.isDefault === 'boolean') {
        setAndroidDefault(detail.isDefault);
      } else {
        setAndroidDefault(isDefaultLauncher());
      }
      if (typeof detail?.isDialer === 'boolean') {
        setAndroidDialer(detail.isDialer);
      } else {
        setAndroidDialer(isDefaultDialer());
      }
    };
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener('android-default-launcher-changed', onLauncherChange);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('android-default-launcher-changed', onLauncherChange);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  // Form state for Contact Add/Edit
  const [nameInput, setNameInput] = useState('');
  const [relationInput, setRelationInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [emergencyInput, setEmergencyInput] = useState(false);

  const triggerNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2800);
  };

  const openNewContactForm = () => {
    setEditingContact({
      id: `contact-${Date.now()}`,
      nameFa: '',
      nameEn: '',
      relationFa: '',
      relationEn: '',
      phone: '',
      isEmergency: false,
    });
    setNameInput('');
    setRelationInput('');
    setPhoneInput('');
    setEmergencyInput(false);
  };

  const openEditContactForm = (contact: Contact) => {
    setEditingContact(contact);
    setNameInput(lang === 'fa' ? contact.nameFa : contact.nameEn);
    setRelationInput((lang === 'fa' ? contact.relationFa : contact.relationEn) ?? '');
    setPhoneInput(contact.phone);
    setEmergencyInput(contact.isEmergency);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContact || !nameInput.trim() || !phoneInput.trim()) return;

    const cleanName = nameInput.trim();
    const cleanRelation = relationInput.trim();
    const updated: Contact = {
      ...editingContact,
      nameFa: lang === 'fa' ? cleanName : editingContact.nameFa || cleanName,
      nameEn: lang === 'en' ? cleanName : editingContact.nameEn || cleanName,
      relationFa:
        lang === 'fa' ? cleanRelation : editingContact.relationFa || cleanRelation,
      relationEn:
        lang === 'en' ? cleanRelation : editingContact.relationEn || cleanRelation,
      phone: phoneInput.trim(),
      isEmergency: emergencyInput,
    };
    onSaveContact(updated);
    setEditingContact(null);
    triggerNotice(t.contactSavedNotice);
  };

  return (
    <div className="min-h-screen w-full md:max-w-2xl lg:max-w-5xl md:mx-auto bg-light-surface dark:bg-dark-surface flex flex-col justify-between">
      {/* Minimal Airy Admin Header */}
      <header className="px-page-margin pt-gutter-lg pb-gutter-md bg-light-surface dark:bg-dark-surface border-b border-light-surface-container-high dark:border-dark-surface-container-high flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span
            className="material-symbols-outlined text-[36px] text-light-primary dark:text-dark-primary shrink-0"
            aria-hidden="true"
          >
            admin_panel_settings
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-light-primary dark:text-dark-primary truncate">
            {t.adminTitle}
          </h1>
        </div>
        <span className="px-gutter-md py-gutter-xs rounded-full bg-warning-amber text-on-warning-amber font-label text-label-sm shrink-0 whitespace-nowrap">
          {t.pinLockedBadge}
        </span>
      </header>

      {/* Only 4 Clear Admin Options */}
      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-md">
        {notice && (
          <div
            role="status"
            className="p-gutter-md rounded-lg bg-call-green text-on-call-green font-label text-label-sm text-center shadow-sm"
          >
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {/* 1. Add/Edit Contacts */}
          <button
            type="button"
            onClick={() => setShowContactsManager(true)}
            className="min-h-[96px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-between gap-gutter-md text-start active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <span
                className="material-symbols-outlined text-[40px] text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              >
                person_add
              </span>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.addEditContactsTitle}
                </span>
                <span className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t.activeContactsCount(contacts.length)}
                </span>
              </div>
            </div>
            <span
              className="material-symbols-outlined text-[36px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0"
              aria-hidden="true"
            >
              {lang === 'fa' ? 'chevron_left' : 'chevron_right'}
            </span>
          </button>

          {/* 2. Change PIN */}
          <button
            type="button"
            onClick={() => setShowPinChanger(true)}
            className="min-h-[96px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-between gap-gutter-md text-start active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <span
                className="material-symbols-outlined text-[40px] text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              >
                pin
              </span>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.changePinTitle}
                </span>
                <span className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t.pinActiveSubtitle}
                </span>
              </div>
            </div>
            <span
              className="material-symbols-outlined text-[36px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0"
              aria-hidden="true"
            >
              {lang === 'fa' ? 'chevron_left' : 'chevron_right'}
            </span>
          </button>

          {/* 3. Font Size */}
          <button
            type="button"
            onClick={onCycleFontScale}
            className="min-h-[96px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-between gap-gutter-md text-start active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <span
                className="material-symbols-outlined text-[40px] text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              >
                format_size
              </span>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.fontSizeTitle}
                </span>
                <span className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t.fontSizeLabels[fontScale]}
                </span>
              </div>
            </div>
            <span className="px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shrink-0 whitespace-nowrap">
              {t.changeAction}
            </span>
          </button>

          {/* 4. Language */}
          <button
            type="button"
            onClick={onToggleLanguage}
            className="min-h-[96px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-between gap-gutter-md text-start active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <span
                className="material-symbols-outlined text-[40px] text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              >
                language
              </span>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.languageTitle}
                </span>
                <span className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t.languageValue}
                </span>
              </div>
            </div>
            <span className="px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shrink-0 whitespace-nowrap">
              {t.changeAction}
            </span>
          </button>

          {/* 5. Default Android Launcher */}
          <button
            type="button"
            onClick={() => {
              if (inAndroidApk && !androidDefault) {
                requestDefaultLauncher();
              } else {
                setShowLauncherSetup(true);
              }
            }}
            className="min-h-[96px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-between gap-gutter-md text-start active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <span
                className="material-symbols-outlined text-[40px] text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              >
                home_app_logo
              </span>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.launcherOptionTitle}
                </span>
                <span className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {inAndroidApk
                    ? androidDefault
                      ? t.launcherDefaultActive
                      : t.launcherSelectPrompt
                    : t.launcherApkReady}
                </span>
              </div>
            </div>
            <span
              className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-sm shrink-0 whitespace-nowrap ${
                inAndroidApk && androidDefault
                  ? 'bg-call-green text-on-call-green'
                  : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
              }`}
            >
              {inAndroidApk && androidDefault ? '✓' : t.changeAction}
            </span>
          </button>

          {/* 6. Default Phone App (for real InCallService answer/disconnect) */}
          <button
            type="button"
            onClick={() => {
              if (inAndroidApk && !androidDialer) {
                requestDefaultDialer();
              } else {
                setShowLauncherSetup(true);
              }
            }}
            className="min-h-[96px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-between gap-gutter-md text-start active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <span
                className="material-symbols-outlined text-[40px] text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              >
                phone_in_talk
              </span>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.dialerOptionTitle}
                </span>
                <span className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {inAndroidApk
                    ? androidDialer
                      ? t.dialerDefaultActive
                      : t.dialerSelectPrompt
                    : t.dialerSelectPrompt}
                </span>
              </div>
            </div>
            <span
              className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-sm shrink-0 whitespace-nowrap ${
                inAndroidApk && androidDialer
                  ? 'bg-call-green text-on-call-green'
                  : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
              }`}
            >
              {inAndroidApk && androidDialer ? '✓' : t.changeAction}
            </span>
          </button>
        </div>
      </main>

      {/* Exit Back to Home */}
      <footer className="px-page-margin py-gutter-md bg-light-surface dark:bg-dark-surface border-t border-light-surface-container-high dark:border-dark-surface-container-high">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[80px] w-full max-w-md mx-auto px-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-sm flex items-center justify-center gap-gutter-md active:scale-95 transition-transform duration-tap-feedback focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
        >
          <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
            {lang === 'fa' ? 'arrow_forward' : 'arrow_back'}
          </span>
          <span className="font-title text-title-lg whitespace-nowrap shrink-0">
            {t.backToHome}
          </span>
        </button>
      </footer>

      {/* Change PIN Modal */}
      {showPinChanger && (
        <PinModal
          lang={lang}
          mode="change"
          title={t.pinModalChangeTitle}
          subtitle={t.pinModalChangeSubtitle}
          expectedPin={adminPin}
          showHint={false}
          onSuccess={(newPin) => {
            onChangePin(newPin);
            setShowPinChanger(false);
            triggerNotice(t.pinSavedNotice);
          }}
          onCancel={() => setShowPinChanger(false)}
        />
      )}

      {/* Contacts Manager Modal */}
      {showContactsManager && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contactsManagerTitle"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-lg max-h-[90vh] rounded-lg bg-light-surface dark:bg-dark-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-xl flex flex-col overflow-hidden">
            <header className="p-gutter-md border-b border-light-surface-container-high dark:border-dark-surface-container-high flex items-center justify-between gap-gutter-sm">
              <h2
                id="contactsManagerTitle"
                className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
              >
                {editingContact ? t.editContactLabel : t.addEditContactsTitle}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingContact(null);
                  setShowContactsManager(false);
                }}
                aria-label={t.closeLabel}
                className="min-h-[48px] min-w-[48px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-gutter-md flex flex-col gap-gutter-md">
              {editingContact ? (
                <form onSubmit={handleFormSubmit} className="flex flex-col gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {t.contactNameLabel}
                    </span>
                    <input
                      type="text"
                      required
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="min-h-[56px] px-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high font-body text-body-lg text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-4 focus:ring-warning-amber"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {t.contactRelationLabel}
                    </span>
                    <input
                      type="text"
                      value={relationInput}
                      onChange={(e) => setRelationInput(e.target.value)}
                      className="min-h-[56px] px-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high font-body text-body-lg text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-4 focus:ring-warning-amber"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {t.contactPhoneLabel}
                    </span>
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="min-h-[56px] px-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high font-mono text-body-lg text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-4 focus:ring-warning-amber"
                    />
                  </label>

                  <label className="min-h-[56px] p-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container flex items-center gap-gutter-md cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emergencyInput}
                      onChange={(e) => setEmergencyInput(e.target.checked)}
                      className="w-6 h-6 accent-end-red rounded"
                    />
                    <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {t.emergencyContactToggle}
                    </span>
                  </label>

                  <div className="flex items-center gap-gutter-sm pt-gutter-sm">
                    <button
                      type="submit"
                      className="flex-1 min-h-[64px] rounded-lg bg-call-green text-on-call-green font-title text-title-lg active:scale-95 transition-transform"
                    >
                      {t.saveLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingContact(null)}
                      className="min-h-[64px] px-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg"
                    >
                      {t.cancelLabel}
                    </button>
                  </div>

                  {contacts.some((c) => c.id === editingContact.id) &&
                    contacts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteContact(editingContact.id);
                          setEditingContact(null);
                          triggerNotice(t.contactSavedNotice);
                        }}
                        className="min-h-[56px] w-full rounded-lg bg-end-red text-on-end-red font-label text-label-lg active:scale-95 transition-transform"
                      >
                        {t.deleteLabel}
                      </button>
                    )}
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={openNewContactForm}
                    className="min-h-[68px] w-full px-gutter-md rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center gap-gutter-sm font-title text-title-lg active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                      person_add
                    </span>
                    <span>{t.addContactLabel}</span>
                  </button>

                  <ul className="flex flex-col gap-gutter-sm">
                    {contacts.map((c) => {
                      const displayName = lang === 'fa' ? c.nameFa : c.nameEn;
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => openEditContactForm(c)}
                            className="w-full min-h-[76px] p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high flex items-center gap-gutter-md text-start active:scale-95 transition-transform"
                          >
                            <Avatar
                              src={c.avatar}
                              name={displayName}
                              sizeClass="w-[52px] h-[52px]"
                            />
                            <div className="flex-1 min-w-0 flex flex-col">
                              <span className="font-headline text-body-lg text-light-on-surface dark:text-dark-on-surface truncate">
                                {displayName}
                              </span>
                              <span
                                dir="ltr"
                                className={`font-mono text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums ${
                                  lang === 'fa' ? 'text-right' : 'text-left'
                                }`}
                              >
                                {c.phone}
                              </span>
                            </div>
                            <span
                              className="material-symbols-outlined text-[28px] text-light-primary dark:text-dark-primary shrink-0"
                              aria-hidden="true"
                            >
                              edit
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Default Android Launcher Setup Modal */}
      {showLauncherSetup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="launcherSetupTitle"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface dark:bg-dark-surface border border-light-surface-container-high dark:border-dark-surface-container-high shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span
                  className="material-symbols-outlined text-[32px] text-light-primary dark:text-dark-primary shrink-0"
                  aria-hidden="true"
                >
                  smartphone
                </span>
                <h2
                  id="launcherSetupTitle"
                  className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface truncate"
                >
                  {t.launcherSetupTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLauncherSetup(false)}
                aria-label={t.closeLabel}
                className="min-h-[48px] min-w-[48px] rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <p className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {t.launcherPhoneOnlyGuarantee}
            </p>

            <div className="p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-surface-container-high dark:border-dark-surface-container-high flex flex-col gap-gutter-sm">
              <h3 className="font-title text-body-lg text-light-primary dark:text-dark-primary">
                {t.launcherStepsHeading}
              </h3>
              <p className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {t.launcherStep1}
              </p>
              <p className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {t.launcherStep2}
              </p>
              <p className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {t.launcherStep3}
              </p>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {inAndroidApk ? (
                <>
                  <button
                    type="button"
                    onClick={() => requestDefaultLauncher()}
                    className="min-h-[68px] w-full px-gutter-lg rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-title text-title-lg active:scale-95 transition-transform"
                  >
                    {t.launcherSelectButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDefaultDialer()}
                    className="min-h-[68px] w-full px-gutter-lg rounded-lg bg-call-green text-on-call-green font-title text-title-lg active:scale-95 transition-transform"
                  >
                    {t.dialerOptionTitle}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    const next = await toggleFullscreenKiosk();
                    setIsFullscreen(next);
                  }}
                  className="min-h-[68px] w-full px-gutter-lg rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-title text-title-lg active:scale-95 transition-transform"
                >
                  {isFullscreen
                    ? t.launcherExitFullscreenButton
                    : t.launcherFullscreenButton}
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowLauncherSetup(false)}
                className="min-h-[56px] w-full rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg active:scale-95 transition-transform"
              >
                {t.closeLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
