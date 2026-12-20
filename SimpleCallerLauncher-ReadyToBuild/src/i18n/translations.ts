import { FontScale, Language } from '../types';

export interface Translations {
  appName: string;
  searchPlaceholder: string;
  searchAria: string;
  voiceLabel: string;
  voiceAria: string;
  voiceListening: string;
  voiceUnavailable: string;
  contactsTab: string;
  keypadTab: string;
  emergencyTab: string;
  callingModeAria: string;
  keypadAria: string;
  clearLabel: string;
  clearAllLabel: string;
  callLabel: string;
  backLabel: string;
  backToHome: string;
  muteLabel: string;
  mutedLabel: string;
  speakerLabel: string;
  endCallLabel: string;
  callingStatus: string;
  emergencyTitle: string;
  emergencyServicesNumber: string;
  emergencyServicesLabel: string;
  callPrefix: string;
  exitWithAdminPin: string;
  adminTitle: string;
  pinLockedBadge: string;
  addEditContactsTitle: string;
  activeContactsCount: (count: number) => string;
  changePinTitle: string;
  pinActiveSubtitle: string;
  fontSizeTitle: string;
  fontSizeLabels: Record<FontScale, string>;
  changeAction: string;
  languageTitle: string;
  languageValue: string;
  darkModeLabel: string;
  lightModeLabel: string;
  adminSettingsAria: string;
  noContactsFound: string;
  clearSearch: string;
  enterNumberPrompt: string;
  unknownNumber: string;
  pinModalExitTitle: string;
  pinModalAdminTitle: string;
  pinModalChangeTitle: string;
  pinModalSubtitle: string;
  pinModalChangeSubtitle: string;
  pinWrongError: string;
  pinHint: (pin: string) => string;
  cancelLabel: string;
  saveLabel: string;
  deleteLabel: string;
  addContactLabel: string;
  editContactLabel: string;
  contactNameLabel: string;
  contactRelationLabel: string;
  contactPhoneLabel: string;
  emergencyContactToggle: string;
  closeLabel: string;
  pinSavedNotice: string;
  contactSavedNotice: string;
  voiceDialTitle: string;
  voiceDialPrompt: string;
  voiceDialExamples: string;
  voiceDialCallingIn: (seconds: number) => string;
  voiceDialCallNow: string;
  voiceDialTryAgain: string;
  voiceDialNoMatch: string;
  voiceDialFallbackNotice: string;
  voiceDialFallbackPlaceholder: string;
  voiceDialTestSubmit: string;
  voiceDialButtonLabel: string;
  voiceDialAnnouncementPrefix: string;
  launcherOptionTitle: string;
  launcherDefaultActive: string;
  launcherSelectPrompt: string;
  launcherApkReady: string;
  launcherSetupTitle: string;
  launcherPhoneOnlyGuarantee: string;
  launcherStepsHeading: string;
  launcherStep1: string;
  launcherStep2: string;
  launcherStep3: string;
  launcherSelectButton: string;
  launcherFullscreenButton: string;
  launcherExitFullscreenButton: string;
  dialerOptionTitle: string;
  dialerDefaultActive: string;
  dialerSelectPrompt: string;
  incomingCallStatus: string;
  answerCallLabel: string;
  declineCallLabel: string;
  maxVolumeLockedBadge: string;
  screenAwakeBadge: string;
  powerWarningAlertTitle: string;
  powerWarningDismiss: string;
}

const faDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => faDigits[Number(d)] ?? d);
}

export const translations: Record<Language, Translations> = {
  fa: {
    appName: 'تماس ساده',
    searchPlaceholder: 'جستجوی نام...',
    searchAria: 'جستجوی نام مخاطب',
    voiceLabel: 'صدا',
    voiceAria: 'شماره‌گیری صوتی',
    voiceListening: 'در حال شنیدن...',
    voiceUnavailable: 'تشخیص گفتار مرورگر در دسترس نیست',
    contactsTab: 'مخاطبین',
    keypadTab: 'شماره‌گیر',
    emergencyTab: 'تماس اضطراری',
    callingModeAria: 'حالت تماس',
    keypadAria: 'صفحه‌کلید شماره',
    clearLabel: 'پاک کردن',
    clearAllLabel: 'پاک کردن همه',
    callLabel: 'تماس',
    backLabel: 'بازگشت',
    backToHome: 'بازگشت به خانه',
    muteLabel: 'بی‌صدا',
    mutedLabel: 'صدا قطع شد',
    speakerLabel: 'بلندگو',
    endCallLabel: 'پایان تماس',
    callingStatus: 'در حال برقراری تماس...',
    emergencyTitle: 'تماس اضطراری',
    emergencyServicesNumber: '112 / 911',
    emergencyServicesLabel: 'اورژانس و پلیس',
    callPrefix: 'تماس با ',
    exitWithAdminPin: 'خروج (با رمز مدیر)',
    adminTitle: 'تنظیمات مدیر',
    pinLockedBadge: 'قفل با رمز',
    addEditContactsTitle: 'افزودن یا ویرایش مخاطب',
    activeContactsCount: (count: number) => `${toPersianDigits(count)} مخاطب فعال`,
    changePinTitle: 'تغییر رمز مدیر',
    pinActiveSubtitle: 'رمز ۴ رقمی فعال',
    fontSizeTitle: 'اندازه نوشته',
    fontSizeLabels: {
      standard: 'معمولی',
      large: 'بزرگ',
      xlarge: 'بسیار بزرگ',
    },
    changeAction: 'تغییر',
    languageTitle: 'زبان برنامه',
    languageValue: 'فارسی',
    darkModeLabel: 'حالت شب',
    lightModeLabel: 'حالت روز',
    adminSettingsAria: 'تنظیمات مدیر',
    noContactsFound: 'مخاطبی با این نام پیدا نشد',
    clearSearch: 'پاک کردن جستجو',
    enterNumberPrompt: 'شماره را وارد کنید',
    unknownNumber: 'شماره جدید',
    pinModalExitTitle: 'خروج از حالت اضطراری',
    pinModalAdminTitle: 'ورود به تنظیمات مدیر',
    pinModalChangeTitle: 'تغییر رمز ۴ رقمی',
    pinModalSubtitle: 'لطفاً رمز ۴ رقمی مدیر را وارد کنید',
    pinModalChangeSubtitle: 'رمز ۴ رقمی جدید را وارد کنید',
    pinWrongError: 'رمز وارد شده اشتباه است',
    pinHint: (pin: string) => `رمز پیش‌فرض: ${pin}`,
    cancelLabel: 'انصراف',
    saveLabel: 'ذخیره',
    deleteLabel: 'حذف مخاطب',
    addContactLabel: 'افزودن مخاطب جدید',
    editContactLabel: 'ویرایش مخاطب',
    contactNameLabel: 'نام مخاطب',
    contactRelationLabel: 'نسبت (اختیاری)',
    contactPhoneLabel: 'شماره تلفن',
    emergencyContactToggle: 'نمایش در تماس اضطراری (حداکثر ۳ نفر)',
    closeLabel: 'بستن',
    pinSavedNotice: 'رمز مدیر با موفقیت تغییر کرد',
    contactSavedNotice: 'تغییرات ذخیره شد',
    voiceDialTitle: 'تماس صوتی خودکار',
    voiceDialPrompt: 'نام مخاطب یا شماره تلفن را بگویید',
    voiceDialExamples: 'مثال: «تماس با مریم»، «دکتر رضایی» یا «۰۹۱۲ ۳۴۵ ۶۷۸۹»',
    voiceDialCallingIn: (seconds: number) =>
      `تماس خودکار تا ${toPersianDigits(seconds)} ثانیه دیگر...`,
    voiceDialCallNow: 'هم‌اکنون تماس بگیر',
    voiceDialTryAgain: 'تلاش دوباره',
    voiceDialNoMatch: 'مخاطب یا شماره معتبری تشخیص داده نشد. دوباره بگویید.',
    voiceDialFallbackNotice:
      'دسترسی به میکروفون در دسترس نیست. می‌توانید دستور صوتی را بنویسید یا انتخاب کنید:',
    voiceDialFallbackPlaceholder: 'مثال: تماس با مریم یا 09123456789',
    voiceDialTestSubmit: 'اجرای دستور',
    voiceDialButtonLabel: 'تماس صوتی',
    voiceDialAnnouncementPrefix: 'در حال تماس با ',
    launcherOptionTitle: 'لانچر پیش‌فرض اندروید',
    launcherDefaultActive: 'به عنوان لانچر پیش‌فرض فعال است',
    launcherSelectPrompt: 'انتخاب به عنوان صفحه اصلی گوشی',
    launcherApkReady: 'فقط تماس · بدون هیچ برنامه دیگر',
    launcherSetupTitle: 'تنظیم لانچر فقط-تماس اندروید',
    launcherPhoneOnlyGuarantee:
      'این لانچر فقط قابلیت تماس، مخاطبین، شماره‌گیری صوتی و تماس اضطراری دارد. هیچ برنامه، مرورگر یا منوی اضافه‌ای در دسترس نیست و دکمه بازگشت کاربر را در لانچر نگه می‌دارد.',
    launcherStepsHeading: 'مراحل فعال‌سازی روی گوشی اندروید:',
    launcherStep1: '۱. پروژه آماده اندروید در پوشه android/ را نصب کنید (npm run build:android).',
    launcherStep2: '۲. دکمه Home گوشی را بزنید یا به مسیر Settings → Apps → Default Apps → Home App بروید.',
    launcherStep3: '۳. گزینه «تماس ساده» را به عنوان لانچر پیش‌فرض (Always) انتخاب کنید.',
    launcherSelectButton: 'انتخاب به عنوان لانچر پیش‌فرض',
    launcherFullscreenButton: 'اجرای تمام‌صفحه کیوسک',
    launcherExitFullscreenButton: 'خروج از تمام‌صفحه',
    dialerOptionTitle: 'برنامه تماس پیش‌فرض گوشی',
    dialerDefaultActive: 'برنامه تماس پیش‌فرض فعال است',
    dialerSelectPrompt: 'انتخاب برای پاسخ و قطع واقعی تماس‌ها',
    incomingCallStatus: 'تماس ورودی...',
    answerCallLabel: 'پاسخ',
    declineCallLabel: 'رد تماس',
    maxVolumeLockedBadge: 'صدای تماس: حداکثر (قفل)',
    screenAwakeBadge: 'صفحه روشن می‌ماند',
    powerWarningAlertTitle: 'هشدار: تماس هنوز قطع نشده است! گوشی را خاموش نکنید.',
    powerWarningDismiss: 'متوجه شدم',
  },
  en: {
    appName: 'Simple Caller',
    searchPlaceholder: 'Search name...',
    searchAria: 'Search contact name',
    voiceLabel: 'Voice',
    voiceAria: 'Voice dialing',
    voiceListening: 'Listening...',
    voiceUnavailable: 'Browser speech recognition unavailable',
    contactsTab: 'Contacts',
    keypadTab: 'Keypad',
    emergencyTab: 'Emergency',
    callingModeAria: 'Calling mode',
    keypadAria: 'Number keypad',
    clearLabel: 'Clear',
    clearAllLabel: 'Clear all',
    callLabel: 'Call',
    backLabel: 'Back',
    backToHome: 'Back to Home',
    muteLabel: 'Mute',
    mutedLabel: 'Muted',
    speakerLabel: 'Speaker',
    endCallLabel: 'End Call',
    callingStatus: 'Connecting...',
    emergencyTitle: 'Emergency',
    emergencyServicesNumber: '112 / 911',
    emergencyServicesLabel: 'Emergency Services',
    callPrefix: 'Call ',
    exitWithAdminPin: 'Exit (Admin PIN)',
    adminTitle: 'Admin Settings',
    pinLockedBadge: 'PIN Locked',
    addEditContactsTitle: 'Add or Edit Contacts',
    activeContactsCount: (count: number) => `${count} active contacts`,
    changePinTitle: 'Change Admin PIN',
    pinActiveSubtitle: '4-digit PIN active',
    fontSizeTitle: 'Font Size',
    fontSizeLabels: {
      standard: 'Standard',
      large: 'Large',
      xlarge: 'Extra Large',
    },
    changeAction: 'Change',
    languageTitle: 'App Language',
    languageValue: 'English',
    darkModeLabel: 'Dark Mode',
    lightModeLabel: 'Light Mode',
    adminSettingsAria: 'Admin Settings',
    noContactsFound: 'No matching contacts found',
    clearSearch: 'Clear search',
    enterNumberPrompt: 'Enter number',
    unknownNumber: 'Dialed Number',
    pinModalExitTitle: 'Exit Emergency Mode',
    pinModalAdminTitle: 'Unlock Admin Settings',
    pinModalChangeTitle: 'Set New 4-Digit PIN',
    pinModalSubtitle: 'Please enter the 4-digit admin PIN',
    pinModalChangeSubtitle: 'Enter a new 4-digit PIN',
    pinWrongError: 'Incorrect PIN. Please try again.',
    pinHint: (pin: string) => `Default PIN: ${pin}`,
    cancelLabel: 'Cancel',
    saveLabel: 'Save',
    deleteLabel: 'Delete Contact',
    addContactLabel: 'Add New Contact',
    editContactLabel: 'Edit Contact',
    contactNameLabel: 'Contact Name',
    contactRelationLabel: 'Relationship (optional)',
    contactPhoneLabel: 'Phone Number',
    emergencyContactToggle: 'Show in Emergency screen (up to 3)',
    closeLabel: 'Close',
    pinSavedNotice: 'Admin PIN updated',
    contactSavedNotice: 'Changes saved',
    voiceDialTitle: 'Hands-Free Voice Dial',
    voiceDialPrompt: 'Say a contact name or phone number',
    voiceDialExamples: 'Try: "Call Maryam", "Dr. Rezaei", or "0912 345 6789"',
    voiceDialCallingIn: (seconds: number) => `Calling automatically in ${seconds}s...`,
    voiceDialCallNow: 'Call Now',
    voiceDialTryAgain: 'Try Again',
    voiceDialNoMatch: 'No matching contact or number found. Please try again.',
    voiceDialFallbackNotice:
      'Microphone speech recognition is unavailable here. Type or pick a spoken command:',
    voiceDialFallbackPlaceholder: 'e.g. Call Maryam or 09123456789',
    voiceDialTestSubmit: 'Dial Command',
    voiceDialButtonLabel: 'Voice Dial',
    voiceDialAnnouncementPrefix: 'Calling ',
    launcherOptionTitle: 'Default Android Launcher',
    launcherDefaultActive: 'Active as Default Home Launcher',
    launcherSelectPrompt: 'Set as Default Home Screen',
    launcherApkReady: 'Calls Only · No Other Apps',
    launcherSetupTitle: 'Phone-Only Android Launcher Setup',
    launcherPhoneOnlyGuarantee:
      'This launcher provides calling, contacts, voice dialing, and emergency calls only. No app drawer, browser, or external apps exist, and Back navigation stays locked inside the dialer.',
    launcherStepsHeading: 'How to enable on Android:',
    launcherStep1: '1. Build and install the included Android project in android/ (npm run build:android).',
    launcherStep2: '2. Press the Home button or open Settings → Apps → Default Apps → Home App.',
    launcherStep3: '3. Choose "Simple Caller" as your default launcher (Always).',
    launcherSelectButton: 'Set as Default Launcher',
    launcherFullscreenButton: 'Enter Fullscreen Kiosk',
    launcherExitFullscreenButton: 'Exit Fullscreen',
    dialerOptionTitle: 'Default Phone App',
    dialerDefaultActive: 'Default Phone App Active',
    dialerSelectPrompt: 'Enable real call answering & ending',
    incomingCallStatus: 'Incoming call...',
    answerCallLabel: 'Answer',
    declineCallLabel: 'Decline',
    maxVolumeLockedBadge: 'Call Volume: Max (Locked)',
    screenAwakeBadge: 'Screen Kept Awake',
    powerWarningAlertTitle: 'Warning: Call still active! Do not turn off phone.',
    powerWarningDismiss: 'OK',
  },
};
