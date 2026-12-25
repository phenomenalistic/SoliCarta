import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { detectInitialLang, getLangDir, isRtlLang, SUPPORTED_LANGS } from '../src/engine/lang';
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

describe('Service Worker Safety', () => {
  it('recursively precaches all built chunks, excludes redirecting /index.html, and uses stripRedirect', () => {
    const gen = fs.readFileSync(path.resolve('tools/generate-sw.mjs'), 'utf8');
    expect(gen).toContain("entry.name !== 'index.html'");
    expect(gen).toContain('stripRedirect');
    expect(gen).toContain('walk(distDir)');
  });
});

describe('Language Detection, Alphabetical Switcher & RTL', () => {
  it('lists all 6 supported languages alphabetically, detects browser language, and sets RTL only for AR', () => {
    expect(SUPPORTED_LANGS).toEqual(['ar', 'en', 'es', 'fr', 'ru', 'uk']);
    expect(detectInitialLang('uk', ['es-ES'])).toBe('uk');
    expect(detectInitialLang(null, ['es-VE', 'en-US'])).toBe('es');
    expect(detectInitialLang(null, ['uk-UA'])).toBe('uk');
    expect(detectInitialLang(null, ['ar-MA'])).toBe('ar');
    expect(detectInitialLang(null, ['fr-SN'])).toBe('fr');
    expect(detectInitialLang(null, ['ru-RU'])).toBe('ru');
    expect(detectInitialLang(null, ['de-DE', 'it-IT'])).toBe('en');
    expect(detectInitialLang(undefined, [])).toBe('en');

    expect(isRtlLang('ar')).toBe(true);
    expect(getLangDir('ar')).toBe('rtl');
    for (const ltr of ['en', 'es', 'fr', 'ru', 'uk'] as const) {
      expect(isRtlLang(ltr)).toBe(false);
      expect(getLangDir(ltr)).toBe('ltr');
    }
  });
});

describe('Maskable Icon Safe Zone (Android Adaptive Icons)', () => {
  it('keeps all foreground pixels of icon-maskable-512.png inside the 76% safe circle', () => {
    const png = fs.readFileSync(path.resolve('public/icons/icon-maskable-512.png'));
    let pos = 8;
    const idatChunks: Buffer[] = [];
    while (pos < png.length) {
      const len = png.readUInt32BE(pos);
      const type = png.subarray(pos + 4, pos + 8).toString('ascii');
      if (type === 'IDAT') idatChunks.push(png.subarray(pos + 8, pos + 8 + len));
      pos += 12 + len;
    }
    const raw = zlib.inflateSync(Buffer.concat(idatChunks));
    const size = 512;
    const bgR = raw[1];
    const bgG = raw[2];
    const bgB = raw[3];
    let maxDist = 0;
    let redPixels = 0;

    for (let y = 0; y < size; y++) {
      const row = y * (size * 4 + 1);
      for (let x = 0; x < size; x++) {
        const i = row + 1 + x * 4;
        const r = raw[i], g = raw[i + 1], b = raw[i + 2];
        if (r !== bgR || g !== bgG || b !== bgB) {
          const dist = Math.hypot(x - size / 2, y - size / 2);
          if (dist > maxDist) maxDist = dist;
          if (r > 180 && g < 80) redPixels += 1;
        }
      }
    }

    expect(redPixels).toBeGreaterThan(2000);
    expect(maxDist / size).toBeLessThan(0.38);
  });
});
