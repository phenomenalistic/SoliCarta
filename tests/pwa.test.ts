import { detectInitialLang, SUPPORTED_LANGS } from '../src/engine/lang';
import { describe, expect, it } from 'vitest';
import { findSpanishVoice } from '../src/pwa/tts';
import { detectInAppBrowser } from '../src/pwa/webview';

describe('PWA Armor Utilities', () => {
  it('detects common in-app WebViews and ignores regular browsers', () => {
    expect(
      detectInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 310.0')
    ).toEqual({ isWebView: true, appName: 'Instagram', platform: 'ios' });

    expect(
      detectInAppBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36')
    ).toEqual({ isWebView: true, appName: null, platform: 'android' });

    expect(
      detectInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15', true, false)
    ).toEqual({ isWebView: true, appName: 'Telegram', platform: 'ios' });

    expect(
      detectInAppBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36')
    ).toEqual({ isWebView: false, appName: null, platform: 'android' });

    expect(
      detectInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    ).toEqual({ isWebView: false, appName: null, platform: 'ios' });
  });

  it('selects Spanish TTS voice strictly when an es-* voice exists', () => {
    expect(findSpanishVoice([{ lang: 'en-US' }, { lang: 'ru-RU' }])).toBeNull();

    const voices = [
      { lang: 'en-US', localService: true, name: 'EN' },
      { lang: 'es-MX', localService: true, name: 'MX' },
      { lang: 'es-ES', localService: false, name: 'ES-Net' },
      { lang: 'es-ES', localService: true, name: 'ES-Local' }
    ];
    expect(findSpanishVoice(voices)?.name).toBe('ES-Local');
    expect(findSpanishVoice([{ lang: 'es-AR', localService: false, name: 'AR' }])?.name).toBe('AR');
  });
});

import fs from 'node:fs';
import path from 'node:path';

describe('Service Worker Safety', () => {
  it('excludes redirecting /index.html from precache and uses stripRedirect', () => {
    const gen = fs.readFileSync(path.resolve('tools/generate-sw.mjs'), 'utf8');
    expect(gen).toContain("entry.name !== 'index.html'");
    expect(gen).toContain('stripRedirect');
  });
});

describe('Language Detection & Switcher', () => {
  it('detects browser language, honors saved preference, and falls back to EN', () => {
    expect(SUPPORTED_LANGS).toEqual(['en', 'es', 'ru']);
    expect(detectInitialLang('ru', ['es-ES'])).toBe('ru');
    expect(detectInitialLang(null, ['es-MX', 'en-US'])).toBe('es');
    expect(detectInitialLang(null, ['ru-RU'])).toBe('ru');
    expect(detectInitialLang(null, ['fr-FR', 'ar-SA'])).toBe('en');
    expect(detectInitialLang(undefined, [])).toBe('en');
  });
});
