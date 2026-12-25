export interface WebViewInfo {
  isWebView: boolean;
  appName: string | null;
  platform: 'ios' | 'android' | 'other';
}

const KNOWN_APPS: Array<{ pattern: RegExp; name: string }> = [
  { pattern: /Telegram|TGWebView/i, name: 'Telegram' },
  { pattern: /WhatsApp/i, name: 'WhatsApp' },
  { pattern: /Instagram/i, name: 'Instagram' },
  { pattern: /FBAN|FBAV|FB_IAB|FBIOS|Messenger/i, name: 'Facebook' },
  { pattern: /TikTok|BytedanceWebview|musical_ly/i, name: 'TikTok' },
  { pattern: /Line\//i, name: 'LINE' },
  { pattern: /Snapchat/i, name: 'Snapchat' }
];

export function detectInAppBrowser(
  userAgent?: string,
  hasTelegramProxy = false,
  isStandalone = false
): WebViewInfo {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const platform: WebViewInfo['platform'] = /iPhone|iPad|iPod/i.test(ua)
    ? 'ios'
    : /Android/i.test(ua)
      ? 'android'
      : 'other';

  if (hasTelegramProxy) {
    return { isWebView: true, appName: 'Telegram', platform };
  }

  for (const app of KNOWN_APPS) {
    if (app.pattern.test(ua)) {
      return { isWebView: true, appName: app.name, platform };
    }
  }

  if (platform === 'android' && /; wv\)|\bVersion\/\d+\.\d+\b.*Chrome\//i.test(ua)) {
    return { isWebView: true, appName: null, platform };
  }

  if (
    platform === 'ios' &&
    !isStandalone &&
    /AppleWebKit/i.test(ua) &&
    !/Safari\//i.test(ua) &&
    !/CriOS|FxiOS|EdgiOS/i.test(ua)
  ) {
    return { isWebView: true, appName: null, platform };
  }

  return { isWebView: false, appName: null, platform };
}

export function detectCurrentWebView(): WebViewInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isWebView: false, appName: null, platform: 'other' };
  }
  const win = window as Window & { TelegramWebviewProxy?: unknown };
  const nav = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    Boolean(nav.standalone) || window.matchMedia?.('(display-mode: standalone)').matches === true;
  return detectInAppBrowser(navigator.userAgent, Boolean(win.TelegramWebviewProxy), isStandalone);
}

export async function copyCurrentUrl(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const url = window.location.href;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const area = document.createElement('textarea');
    area.value = url;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}
