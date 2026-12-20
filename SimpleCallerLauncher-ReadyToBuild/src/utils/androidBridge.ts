interface AndroidCallerBridge {
  isAndroidLauncher?: () => boolean;
  isDefaultLauncher?: () => boolean;
  isDefaultDialer?: () => boolean;
  requestDefaultLauncher?: () => void;
  requestDefaultDialer?: () => void;
  dialNumber?: (phone: string) => void;
  answerCall?: () => void;
  endCall?: () => void;
  setCallMuted?: (muted: boolean) => void;
  setCallSpeaker?: (speaker: boolean) => void;
  setCallActiveState?: (active: boolean) => void;
  forceMaxVolume?: () => void;
  triggerPowerWarningAlert?: () => void;
  setKioskLock?: (enabled: boolean) => void;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

let webWakeLock: WakeLockSentinelLike | null = null;

function getBridge(): AndroidCallerBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { AndroidCaller?: AndroidCallerBridge }).AndroidCaller;
}

export function isAndroidApp(): boolean {
  try {
    return Boolean(getBridge()?.isAndroidLauncher?.());
  } catch {
    return false;
  }
}

export function isDefaultLauncher(): boolean {
  try {
    return Boolean(getBridge()?.isDefaultLauncher?.());
  } catch {
    return false;
  }
}

export function isDefaultDialer(): boolean {
  try {
    return Boolean(getBridge()?.isDefaultDialer?.());
  } catch {
    return false;
  }
}

export function requestDefaultLauncher(): boolean {
  const bridge = getBridge();
  if (bridge?.requestDefaultLauncher) {
    bridge.requestDefaultLauncher();
    return true;
  }
  return false;
}

export function requestDefaultDialer(): boolean {
  const bridge = getBridge();
  if (bridge?.requestDefaultDialer) {
    bridge.requestDefaultDialer();
    return true;
  }
  return false;
}

export function dialWithNativeAndroid(phone: string): boolean {
  const bridge = getBridge();
  if (bridge?.dialNumber) {
    bridge.dialNumber(phone);
    return true;
  }
  return false;
}

export function answerNativeCall(): void {
  try {
    getBridge()?.answerCall?.();
  } catch {
    // ignore
  }
}

export function endNativeCall(): void {
  try {
    getBridge()?.endCall?.();
  } catch {
    // ignore
  }
}

export function setNativeCallMuted(muted: boolean): void {
  try {
    getBridge()?.setCallMuted?.(muted);
  } catch {
    // ignore
  }
}

export function setNativeCallSpeaker(speaker: boolean): void {
  try {
    getBridge()?.setCallSpeaker?.(speaker);
  } catch {
    // ignore
  }
}

export function setNativeCallActiveState(active: boolean): void {
  try {
    getBridge()?.setCallActiveState?.(active);
  } catch {
    // ignore
  }
}

export function forceNativeMaxVolume(): void {
  try {
    getBridge()?.forceMaxVolume?.();
  } catch {
    // ignore
  }
}

export function triggerNativePowerWarning(): void {
  try {
    getBridge()?.triggerPowerWarningAlert?.();
  } catch {
    // ignore
  }
}

export function setNativeKioskLock(enabled: boolean): void {
  try {
    getBridge()?.setKioskLock?.(enabled);
  } catch {
    // ignore
  }
}

export async function requestWebWakeLock(): Promise<void> {
  try {
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (nav.wakeLock && !webWakeLock) {
      webWakeLock = await nav.wakeLock.request('screen');
    }
  } catch {
    // Wake Lock API unavailable or denied
  }
}

export async function releaseWebWakeLock(): Promise<void> {
  try {
    if (webWakeLock) {
      await webWakeLock.release();
      webWakeLock = null;
    }
  } catch {
    webWakeLock = null;
  }
}

export async function toggleFullscreenKiosk(): Promise<boolean> {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      return true;
    } else {
      await document.exitFullscreen();
      return false;
    }
  } catch {
    return Boolean(document.fullscreenElement);
  }
}
