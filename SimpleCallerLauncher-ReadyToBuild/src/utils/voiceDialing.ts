import { Contact, Language } from '../types';

export type VoiceMatchResult =
  | { type: 'emergency'; transcript: string }
  | { type: 'contact'; contact: Contact; transcript: string }
  | { type: 'number'; formattedPhone: string; rawDigits: string; transcript: string }
  | { type: 'none'; transcript: string };

const PERSIAN_DIGITS_MAP: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

const SPOKEN_DIGIT_WORDS: Record<string, string> = {
  // English
  zero: '0',
  oh: '0',
  o: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  // Persian
  صفر: '0',
  یک: '1',
  دو: '2',
  سه: '3',
  چهار: '4',
  پنج: '5',
  شش: '6',
  شیش: '6',
  هفت: '7',
  هشت: '8',
  نه: '9',
};

const COMMAND_PREFIXES = [
  'تماس بگیر با',
  'تماس با',
  'زنگ بزن به',
  'زنگ بزن',
  'بزن به',
  'شماره',
  'تماس',
  'call ',
  'dial ',
  'phone ',
  'ring ',
];

export function normalizeDigits(text: string): string {
  return text.replace(/[۰-۹٠-٩]/g, (ch) => PERSIAN_DIGITS_MAP[ch] ?? ch);
}

function normalizePersianText(text: string): string {
  return normalizeDigits(text)
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200f]/g, ' ')
    .replace(/[()،,.!?؟\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function stripCommandPrefixes(normalized: string): string {
  let result = normalized;
  for (const prefix of COMMAND_PREFIXES) {
    const cleanPrefix = prefix.trim();
    if (result.startsWith(cleanPrefix + ' ')) {
      result = result.slice(cleanPrefix.length).trim();
      break;
    }
  }
  return result;
}

export function extractSpokenDigits(text: string): string {
  const normalized = normalizePersianText(text);
  const tokens = normalized.split(/\s+/);
  let digits = '';

  for (const token of tokens) {
    if (/^[0-9]+$/.test(token)) {
      digits += token;
    } else if (SPOKEN_DIGIT_WORDS[token]) {
      digits += SPOKEN_DIGIT_WORDS[token];
    }
  }

  return digits;
}

export function formatPhoneNumber(digits: string): string {
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) {
    return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  }
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

export function parseVoiceDialCommand(
  rawTranscript: string,
  contacts: Contact[]
): VoiceMatchResult {
  const transcript = rawTranscript.trim();
  if (!transcript) {
    return { type: 'none', transcript };
  }

  const normalized = normalizePersianText(transcript);
  const query = stripCommandPrefixes(normalized);
  const extractedDigits = extractSpokenDigits(query);

  // 1. Check emergency keywords or numbers
  if (
    query.includes('emergency') ||
    query.includes('اضطراری') ||
    query.includes('اورژانس') ||
    query.includes('پلیس') ||
    extractedDigits === '911' ||
    extractedDigits === '112' ||
    extractedDigits === '115' ||
    extractedDigits === '110'
  ) {
    return { type: 'emergency', transcript };
  }

  // 2. Try matching saved contact names or relations
  if (query.length >= 2) {
    let bestContact: Contact | null = null;
    let bestScore = 0;

    for (const contact of contacts) {
      const candidates = [
        contact.nameFa,
        contact.nameEn,
        contact.relationFa ?? '',
        contact.relationEn ?? '',
      ]
        .map((s) => normalizePersianText(s))
        .filter(Boolean);

      for (const candidate of candidates) {
        if (candidate === query) {
          bestContact = contact;
          bestScore = 100;
          break;
        }
        const candidateWords = candidate.split(/\s+/);
        const queryWords = query.split(/\s+/);

        if (candidateWords.some((w) => w.length >= 2 && queryWords.includes(w))) {
          if (80 > bestScore) {
            bestContact = contact;
            bestScore = 80;
          }
        } else if (candidate.includes(query) || query.includes(candidate)) {
          if (60 > bestScore) {
            bestContact = contact;
            bestScore = 60;
          }
        }
      }
      if (bestScore === 100) break;
    }

    if (bestContact) {
      return { type: 'contact', contact: bestContact, transcript };
    }
  }

  // 3. Check if spoken digits match a saved contact or form a dialable phone number
  if (extractedDigits.length >= 3) {
    const matchedByPhone = contacts.find((c) => {
      const cleanPhone = normalizeDigits(c.phone).replace(/\s+/g, '');
      return cleanPhone === extractedDigits || cleanPhone.endsWith(extractedDigits);
    });

    if (matchedByPhone) {
      return { type: 'contact', contact: matchedByPhone, transcript };
    }

    return {
      type: 'number',
      formattedPhone: formatPhoneNumber(extractedDigits),
      rawDigits: extractedDigits,
      transcript,
    };
  }

  return { type: 'none', transcript };
}

export function speakHandsFreeAnnouncement(text: string, lang: Language): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'fa' ? 'fa-IR' : 'en-US';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors
  }
}
