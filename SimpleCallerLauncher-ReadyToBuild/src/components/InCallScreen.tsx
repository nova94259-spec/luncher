import { useEffect, useState } from 'react';
import { ActiveCall, Language } from '../types';
import { translations } from '../i18n/translations';
import {
  answerNativeCall,
  endNativeCall,
  forceNativeMaxVolume,
  releaseWebWakeLock,
  requestWebWakeLock,
  setNativeCallActiveState,
  setNativeCallMuted,
  setNativeCallSpeaker,
  triggerNativePowerWarning,
} from '../utils/androidBridge';
import {
  playCallConnectTone,
  playEndCallTone,
  playIncomingRingTone,
  playPowerOffWarningAlarm,
} from '../utils/audio';
import { Avatar } from './Avatar';

interface InCallScreenProps {
  lang: Language;
  call: ActiveCall;
  onAnswerCall: () => void;
  onEndCall: () => void;
}

function formatCallDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function InCallScreen({
  lang,
  call,
  onAnswerCall,
  onEndCall,
}: InCallScreenProps) {
  const t = translations[lang];
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [powerWarning, setPowerWarning] = useState(false);

  // Keep screen awake & enforce max volume for the entire active call
  useEffect(() => {
    requestWebWakeLock();
    setNativeCallActiveState(true);
    forceNativeMaxVolume();
    setNativeCallSpeaker(true);

    const volumeEnforceId = window.setInterval(() => {
      forceNativeMaxVolume();
    }, 2000);

    return () => {
      window.clearInterval(volumeEnforceId);
      setNativeCallActiveState(false);
      releaseWebWakeLock();
    };
  }, []);

  // Call timer & status audio
  useEffect(() => {
    if (call.status === 'ringing') {
      playIncomingRingTone();
      const ringId = window.setInterval(() => {
        playIncomingRingTone();
      }, 2200);
      return () => window.clearInterval(ringId);
    }

    if (call.status === 'active') {
      playCallConnectTone();
      const timerId = window.setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
      return () => window.clearInterval(timerId);
    }

    return undefined;
  }, [call.status]);

  // Listen for power-off / screen-off attempts while call is active
  useEffect(() => {
    const triggerWarning = () => {
      setPowerWarning(true);
      playPowerOffWarningAlarm();
      triggerNativePowerWarning();
      forceNativeMaxVolume();
    };

    const onAndroidPowerWarn = () => {
      setPowerWarning(true);
      playPowerOffWarningAlarm();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerWarning();
      }
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      triggerWarning();
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('android-power-warning', onAndroidPowerWarn);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      window.removeEventListener('android-power-warning', onAndroidPowerWarn);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setNativeCallMuted(next);
  };

  const handleToggleSpeaker = () => {
    const next = !speaker;
    setSpeaker(next);
    setNativeCallSpeaker(next);
    forceNativeMaxVolume();
  };

  const handleAnswer = () => {
    answerNativeCall();
    forceNativeMaxVolume();
    setNativeCallSpeaker(true);
    onAnswerCall();
  };

  const handleEnd = () => {
    playEndCallTone();
    endNativeCall();
    setNativeCallActiveState(false);
    releaseWebWakeLock();
    onEndCall();
  };

  const displayName = lang === 'fa' ? call.nameFa : call.nameEn;

  return (
    <div className="min-h-screen w-full md:max-w-2xl lg:max-w-4xl md:mx-auto bg-light-surface dark:bg-dark-surface px-page-margin py-gutter-xl flex flex-col justify-between items-center gap-gutter-lg">
      {/* Power-Button Warning Alert Banner */}
      {powerWarning && (
        <div
          role="alert"
          className="w-full p-gutter-md rounded-lg bg-warning-amber text-on-warning-amber shadow-md flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="material-symbols-outlined text-[32px] shrink-0" aria-hidden="true">
              warning
            </span>
            <span className="font-title text-body-lg">{t.powerWarningAlertTitle}</span>
          </div>
          <button
            type="button"
            onClick={() => setPowerWarning(false)}
            className="min-h-[48px] px-gutter-md rounded-md bg-on-warning-amber text-warning-amber font-label text-label-sm shrink-0 whitespace-nowrap"
          >
            {t.powerWarningDismiss}
          </button>
        </div>
      )}

      {/* Contact Info & Very Large Call Timer */}
      <main className="w-full flex flex-col items-center text-center gap-gutter-md pt-gutter-md">
        <Avatar
          src={call.avatar}
          name={displayName}
          sizeClass="w-[144px] h-[144px]"
          borderClass={
            call.isEmergencyService
              ? 'border-4 border-end-red shadow-sm'
              : 'border-4 border-call-green shadow-sm'
          }
          iconName={call.isEmergencyService ? 'emergency' : call.avatar ? undefined : 'person'}
        />

        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface">
            {displayName}
          </h1>
          <p
            dir="ltr"
            className="font-mono text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums"
          >
            {call.phone}
          </p>
        </div>

        {/* Very Large Call Timer / Status */}
        <div className="px-gutter-xl py-gutter-sm rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
          {call.status === 'active' ? (
            <span dir="ltr" className="font-mono text-display-lg tabular-nums">
              {formatCallDuration(seconds)}
            </span>
          ) : (
            <span className="font-headline text-title-lg">
              {call.status === 'ringing' ? t.incomingCallStatus : t.callingStatus}
            </span>
          )}
        </div>

        {/* Clean Unboxed Audio & Wake-Lock Guard Info */}
        <div className="flex flex-wrap items-center justify-center gap-gutter-sm text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
          <span>{t.maxVolumeLockedBadge}</span>
          <span aria-hidden="true">·</span>
          <span>{t.screenAwakeBadge}</span>
        </div>
      </main>

      {/* Controls: Incoming Answer/Decline OR Active Mute/Speaker + Giant Red End Call */}
      <footer className="w-full max-w-md mx-auto flex flex-col gap-gutter-md">
        {call.status === 'ringing' ? (
          <div className="grid grid-cols-2 gap-gutter-md">
            <button
              type="button"
              onClick={handleAnswer}
              className="min-h-[112px] px-gutter-md rounded-lg bg-call-green text-on-call-green shadow-sm flex flex-col items-center justify-center gap-gutter-xs transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
            >
              <span className="material-symbols-outlined text-[48px]" aria-hidden="true">
                call
              </span>
              <span className="font-headline text-title-lg whitespace-nowrap shrink-0">
                {t.answerCallLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={handleEnd}
              className="min-h-[112px] px-gutter-md rounded-lg bg-end-red text-on-end-red shadow-sm flex flex-col items-center justify-center gap-gutter-xs transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
            >
              <span className="material-symbols-outlined text-[48px]" aria-hidden="true">
                call_end
              </span>
              <span className="font-headline text-title-lg whitespace-nowrap shrink-0">
                {t.declineCallLabel}
              </span>
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-gutter-md">
              <button
                type="button"
                aria-pressed={muted}
                onClick={handleToggleMute}
                className={`min-h-[100px] p-gutter-md rounded-lg shadow-sm flex flex-col items-center justify-center gap-gutter-xs transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber ${
                  muted
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[44px]" aria-hidden="true">
                  {muted ? 'mic_off' : 'mic'}
                </span>
                <span className="font-label text-label-lg whitespace-nowrap shrink-0">
                  {muted ? t.mutedLabel : t.muteLabel}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={speaker}
                onClick={handleToggleSpeaker}
                className={`min-h-[100px] p-gutter-md rounded-lg shadow-sm flex flex-col items-center justify-center gap-gutter-xs transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber ${
                  speaker
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-surface-container-high dark:border-dark-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[44px]" aria-hidden="true">
                  {speaker ? 'volume_up' : 'phone_in_talk'}
                </span>
                <span className="font-label text-label-lg whitespace-nowrap shrink-0">
                  {t.speakerLabel}
                </span>
              </button>
            </div>

            {/* Giant Red End Call Button */}
            <button
              type="button"
              onClick={handleEnd}
              className="min-h-[104px] w-full px-gutter-xl py-gutter-lg rounded-lg bg-end-red text-on-end-red shadow-sm flex items-center justify-center gap-gutter-md transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning-amber"
            >
              <span className="material-symbols-outlined text-[52px]" aria-hidden="true">
                call_end
              </span>
              <span className="font-headline text-headline-lg-mobile whitespace-nowrap shrink-0">
                {t.endCallLabel}
              </span>
            </button>
          </>
        )}
      </footer>
    </div>
  );
}
