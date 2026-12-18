/** PWA 설치(beforeinstallprompt) 관련 순수 도우미 */

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export const INSTALL_DISMISS_KEY = 'judo-pulse:install-banner-dismissed';

export function readUserAgent(): string {
  if (typeof navigator === 'undefined') return '';
  return navigator.userAgent ?? '';
}

/** iPhone · iPad · iPod (구형 iPad의 Mac UA 포함) */
export function isIosDevice(ua: string = readUserAgent()): boolean {
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  // iPadOS 13+ 는 데스크톱 Mac UA 를 쓰지만 터치가 된다
  if (/macintosh/i.test(ua) && typeof navigator !== 'undefined' && (navigator as Navigator & { maxTouchPoints?: number }).maxTouchPoints > 1) {
    return true;
  }
  return false;
}

export function isAndroidDevice(ua: string = readUserAgent()): boolean {
  return /android/i.test(ua);
}

/** 이미 홈 화면 앱(standalone)으로 열려 있는지 */
export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) {
      return true;
    }
  } catch {
    /* ignore */
  }
  return Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
}

export function readBannerDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveBannerDismissed(): void {
  try {
    localStorage.setItem(INSTALL_DISMISS_KEY, '1');
  } catch {
    /* ignore */
  }
}
