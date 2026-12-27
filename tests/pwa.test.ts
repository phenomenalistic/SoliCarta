import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { detectInitialLang, getLangDir, isRtlLang, SUPPORTED_LANGS } from '../src/engine/lang';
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

  it('uses the Foliario brand palette in public/favicon.svg and ships valid 192/512 PNG icons', () => {
    const svg = fs.readFileSync(path.resolve('public/favicon.svg'), 'utf8');
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).not.toMatch(/<rect[^>]*width="512"[^>]*height="512"[^>]*fill="#FFFFFF"/i);
    expect(svg).toContain('#FFFFFF');
    expect(svg).toContain('#ECE8DF');
    expect(svg).toContain('#171614');
    expect(svg).toContain('#1F5E48');

    for (const [name, expectedSize] of [
      ['icon-192.png', 192],
      ['icon-512.png', 512],
      ['icon-maskable-512.png', 512]
    ] as const) {
      const buf = fs.readFileSync(path.resolve('public/icons', name));
      expect(buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
      expect(buf.readUInt32BE(16)).toBe(expectedSize);
      expect(buf.readUInt32BE(20)).toBe(expectedSize);
    }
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
    let sagePixels = 0;
    let obsidianPixels = 0;
    let transparentPixels = 0;

    for (let y = 0; y < size; y++) {
      const row = y * (size * 4 + 1);
      for (let x = 0; x < size; x++) {
        const i = row + 1 + x * 4;
        const r = raw[i], g = raw[i + 1], b = raw[i + 2], a = raw[i + 3];
        if (a < 255) transparentPixels += 1;
        if (r !== bgR || g !== bgG || b !== bgB) {
          const dist = Math.hypot(x - size / 2, y - size / 2);
          if (dist > maxDist) maxDist = dist;
          if (g > r + 15 && g > b + 5) sagePixels += 1;
          if (r < 65 && g < 65 && b < 65) obsidianPixels += 1;
        }
      }
    }

    expect(transparentPixels).toBe(0);
    expect(bgR).toBeGreaterThan(220);
    expect(bgG).toBeGreaterThan(220);
    expect(bgB).toBeGreaterThan(215);
    expect(sagePixels).toBeGreaterThan(1000);
    expect(obsidianPixels).toBeGreaterThan(20000);
    expect(maxDist / size).toBeLessThan(0.38);
  });
});
