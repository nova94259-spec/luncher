export type Language = 'fa' | 'en';
export type FontScale = 'standard' | 'large' | 'xlarge';
export type Screen =
  | 'home'
  | 'keypad'
  | 'contact-detail'
  | 'in-call'
  | 'emergency'
  | 'admin';

export interface Contact {
  id: string;
  nameFa: string;
  nameEn: string;
  relationFa?: string;
  relationEn?: string;
  phone: string;
  avatar?: string;
  isEmergency: boolean;
}

export type CallStatus = 'dialing' | 'ringing' | 'active';

export interface ActiveCall {
  contactId?: string;
  nameFa: string;
  nameEn: string;
  phone: string;
  avatar?: string;
  startedFrom: 'home' | 'keypad' | 'contact-detail' | 'emergency';
  isEmergencyService?: boolean;
  status: CallStatus;
  isNativeCall?: boolean;
}
