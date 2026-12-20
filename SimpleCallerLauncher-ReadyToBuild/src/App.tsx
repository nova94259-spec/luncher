import { useEffect, useState } from 'react';
import { INITIAL_CONTACTS } from './data/initialContacts';
import { translations } from './i18n/translations';
import { ActiveCall, Contact, FontScale, Language, Screen } from './types';
import { HomeScreen } from './components/HomeScreen';
import { KeypadScreen } from './components/KeypadScreen';
import { ContactDetailScreen } from './components/ContactDetailScreen';
import { InCallScreen } from './components/InCallScreen';
import { EmergencyScreen } from './components/EmergencyScreen';
import { AdminSettingsScreen } from './components/AdminSettingsScreen';
import { VoiceDialModal } from './components/VoiceDialModal';
import { dialWithNativeAndroid, isAndroidApp } from './utils/androidBridge';
import { normalizeDigits } from './utils/voiceDialing';

const STORAGE_KEYS = {
  contacts: 'simple_caller_contacts_v1',
  lang: 'simple_caller_lang_v1',
  dark: 'simple_caller_dark_v1',
  fontScale: 'simple_caller_font_scale_v1',
  pin: 'simple_caller_pin_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [contacts, setContacts] = useState<Contact[]>(() =>
    loadFromStorage<Contact[]>(STORAGE_KEYS.contacts, INITIAL_CONTACTS)
  );
  const [lang, setLang] = useState<Language>(() =>
    loadFromStorage<Language>(STORAGE_KEYS.lang, 'fa')
  );
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadFromStorage<boolean>(STORAGE_KEYS.dark, false)
  );
  const [fontScale, setFontScale] = useState<FontScale>(() =>
    loadFromStorage<FontScale>(STORAGE_KEYS.fontScale, 'xlarge')
  );
  const [adminPin, setAdminPin] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.pin, '1234')
  );

  const [screen, setScreen] = useState<Screen>('home');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [showVoiceDial, setShowVoiceDial] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'fa' ? 'rtl' : 'ltr';
    html.dataset.fontScale = fontScale;
    if (darkMode) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    document.title = `${translations[lang].appName}`;
  }, [lang, darkMode, fontScale]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.contacts, JSON.stringify(contacts));
      localStorage.setItem(STORAGE_KEYS.lang, JSON.stringify(lang));
      localStorage.setItem(STORAGE_KEYS.dark, JSON.stringify(darkMode));
      localStorage.setItem(STORAGE_KEYS.fontScale, JSON.stringify(fontScale));
      localStorage.setItem(STORAGE_KEYS.pin, JSON.stringify(adminPin));
    } catch {
      // Ignore storage quota errors
    }
  }, [contacts, lang, darkMode, fontScale, adminPin]);

  // Launcher Back-Button Trap: hardware/browser Back navigates inside the launcher and never exits
  useEffect(() => {
    window.history.pushState({ launcher: true }, '');

    const handleBackAction = () => {
      if (showVoiceDial) {
        setShowVoiceDial(false);
        return;
      }
      if (screen === 'keypad' || screen === 'contact-detail' || screen === 'admin') {
        setScreen('home');
      }
    };

    const onPopState = () => {
      window.history.pushState({ launcher: true }, '');
      handleBackAction();
    };

    const onAndroidBack = () => {
      handleBackAction();
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('android-launcher-back', onAndroidBack);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('android-launcher-back', onAndroidBack);
    };
  }, [screen, showVoiceDial]);

  // Sync real Android CallerInCallService state with React UI
  useEffect(() => {
    const onAndroidCallState = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          state: 'RINGING' | 'DIALING' | 'ACTIVE' | 'DISCONNECTED';
          phone: string;
          isIncoming: boolean;
        }>
      ).detail;
      if (!detail) return;

      if (detail.state === 'DISCONNECTED') {
        setActiveCall((prev) => {
          const returnTo = prev?.startedFrom === 'emergency' ? 'emergency' : 'home';
          setScreen(returnTo);
          return null;
        });
        return;
      }

      const cleanDigits = normalizeDigits(detail.phone).replace(/\s+/g, '');
      const matched = contacts.find(
        (c) =>
          normalizeDigits(c.phone).replace(/\s+/g, '') === cleanDigits ||
          (cleanDigits.length >= 7 &&
            normalizeDigits(c.phone).replace(/\s+/g, '').endsWith(cleanDigits.slice(-7)))
      );

      const mappedStatus =
        detail.state === 'RINGING'
          ? 'ringing'
          : detail.state === 'DIALING'
          ? 'dialing'
          : 'active';

      setActiveCall((prev) => ({
        contactId: matched?.id ?? prev?.contactId,
        nameFa: matched?.nameFa ?? prev?.nameFa ?? translations.fa.unknownNumber,
        nameEn: matched?.nameEn ?? prev?.nameEn ?? translations.en.unknownNumber,
        phone: detail.phone || prev?.phone || '',
        avatar: matched?.avatar ?? prev?.avatar,
        startedFrom: prev?.startedFrom ?? 'home',
        isEmergencyService: prev?.isEmergencyService,
        status: mappedStatus,
        isNativeCall: true,
      }));
      setScreen('in-call');
    };

    window.addEventListener('android-call-state', onAndroidCallState);
    return () => window.removeEventListener('android-call-state', onAndroidCallState);
  }, [contacts]);

  // Web preview dialing -> active transition after 1.2s
  useEffect(() => {
    if (!activeCall || activeCall.isNativeCall || activeCall.status !== 'dialing') return;
    const id = window.setTimeout(() => {
      setActiveCall((prev) => (prev ? { ...prev, status: 'active' } : null));
    }, 1200);
    return () => window.clearTimeout(id);
  }, [activeCall]);

  const startCallWithContact = (
    contact: Contact,
    from: 'home' | 'keypad' | 'contact-detail' | 'emergency'
  ) => {
    const native = isAndroidApp();
    if (native) {
      dialWithNativeAndroid(contact.phone);
    }
    setActiveCall({
      contactId: contact.id,
      nameFa: contact.nameFa,
      nameEn: contact.nameEn,
      phone: contact.phone,
      avatar: contact.avatar,
      startedFrom: from,
      status: 'dialing',
      isNativeCall: native,
    });
    setScreen('in-call');
  };

  const startCallWithNumber = (dialed: string, matched?: Contact) => {
    if (matched) {
      startCallWithContact(matched, 'keypad');
      return;
    }
    const native = isAndroidApp();
    if (native) {
      dialWithNativeAndroid(dialed);
    }
    setActiveCall({
      nameFa: translations.fa.unknownNumber,
      nameEn: translations.en.unknownNumber,
      phone: dialed,
      startedFrom: 'keypad',
      status: 'dialing',
      isNativeCall: native,
    });
    setScreen('in-call');
  };

  const startEmergencyServicesCall = () => {
    const native = isAndroidApp();
    if (native) {
      dialWithNativeAndroid('112');
    }
    setActiveCall({
      nameFa: translations.fa.emergencyServicesLabel,
      nameEn: translations.en.emergencyServicesLabel,
      phone: '112 / 911',
      startedFrom: 'emergency',
      isEmergencyService: true,
      status: 'dialing',
      isNativeCall: native,
    });
    setScreen('in-call');
  };

  const handleAnswerCall = () => {
    setActiveCall((prev) => (prev ? { ...prev, status: 'active' } : null));
  };

  const handleEndCall = () => {
    const returnTo = activeCall?.startedFrom === 'emergency' ? 'emergency' : 'home';
    setActiveCall(null);
    setScreen(returnTo);
  };

  const handleSaveContact = (updated: Contact) => {
    setContacts((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      if (exists) {
        return prev.map((c) => (c.id === updated.id ? updated : c));
      }
      return [...prev, updated];
    });
  };

  const handleDeleteContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleCycleFontScale = () => {
    setFontScale((prev) =>
      prev === 'xlarge' ? 'standard' : prev === 'standard' ? 'large' : 'xlarge'
    );
  };

  return (
    <div
      onContextMenu={(e) => {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
          return;
        }
        e.preventDefault();
      }}
      className="min-h-screen w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body overflow-x-hidden select-none"
    >
      {screen === 'home' && (
        <HomeScreen
          lang={lang}
          darkMode={darkMode}
          contacts={contacts}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onOpenAdmin={() => setScreen('admin')}
          onOpenVoiceDial={() => setShowVoiceDial(true)}
          onGoKeypad={() => setScreen('keypad')}
          onGoEmergency={() => setScreen('emergency')}
          onSelectContact={(contact) => {
            setSelectedContact(contact);
            setScreen('contact-detail');
          }}
        />
      )}

      {screen === 'keypad' && (
        <KeypadScreen
          lang={lang}
          darkMode={darkMode}
          contacts={contacts}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onOpenAdmin={() => setScreen('admin')}
          onOpenVoiceDial={() => setShowVoiceDial(true)}
          onGoHome={() => setScreen('home')}
          onCallNumber={startCallWithNumber}
        />
      )}

      {screen === 'contact-detail' && selectedContact && (
        <ContactDetailScreen
          lang={lang}
          contact={selectedContact}
          onBack={() => setScreen('home')}
          onCall={(contact) => startCallWithContact(contact, 'contact-detail')}
        />
      )}

      {screen === 'in-call' && activeCall && (
        <InCallScreen
          lang={lang}
          call={activeCall}
          onAnswerCall={handleAnswerCall}
          onEndCall={handleEndCall}
        />
      )}

      {screen === 'emergency' && (
        <EmergencyScreen
          lang={lang}
          contacts={contacts}
          adminPin={adminPin}
          onCallContact={(contact) => startCallWithContact(contact, 'emergency')}
          onCallEmergencyServices={startEmergencyServicesCall}
          onExitEmergency={() => setScreen('home')}
        />
      )}

      {screen === 'admin' && (
        <AdminSettingsScreen
          lang={lang}
          fontScale={fontScale}
          contacts={contacts}
          adminPin={adminPin}
          onSaveContact={handleSaveContact}
          onDeleteContact={handleDeleteContact}
          onChangePin={setAdminPin}
          onCycleFontScale={handleCycleFontScale}
          onToggleLanguage={() => setLang((prev) => (prev === 'fa' ? 'en' : 'fa'))}
          onBackHome={() => setScreen('home')}
        />
      )}

      {showVoiceDial && (
        <VoiceDialModal
          lang={lang}
          contacts={contacts}
          onCallContact={(contact) => {
            setShowVoiceDial(false);
            startCallWithContact(contact, screen === 'keypad' ? 'keypad' : 'home');
          }}
          onCallNumber={(formattedPhone) => {
            setShowVoiceDial(false);
            startCallWithNumber(formattedPhone);
          }}
          onCallEmergencyServices={() => {
            setShowVoiceDial(false);
            startEmergencyServicesCall();
          }}
          onClose={() => setShowVoiceDial(false)}
        />
      )}
    </div>
  );
}
