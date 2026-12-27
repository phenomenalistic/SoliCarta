import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getAuthorMailto, PROJECT_CONTACT } from '../src/config/contact';
import { isDictLoaded, loadDictionary } from '../src/engine/content';
import { SUPPORTED_LANGS } from '../src/engine/lang';
import type { Lang } from '../src/engine/schema';

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

describe('Foliario v3.1 Quality Gates', () => {
  it('keeps es.json static and lazy-loads inactive UI dictionaries via dynamic import', () => {
    expect(isDictLoaded('es')).toBe(true);
    const contentSrc = fs.readFileSync(path.resolve('src/engine/content.ts'), 'utf8');
    for (const lang of ['ar', 'en', 'fr', 'ru', 'uk']) {
      expect(contentSrc).not.toMatch(new RegExp(`^import\\s+.*${lang}\\.json`, 'm'));
      expect(contentSrc).toContain(`import('../../content/i18n/${lang}.json')`);
    }
  });

  it('enforces 100% i18n key parity across all 6 languages (ar, en, es, fr, ru, uk) with no empty values', async () => {
    const dicts = Object.fromEntries(
      await Promise.all(SUPPORTED_LANGS.map(async (lang) => [lang, await loadDictionary(lang)] as const))
    ) as Record<Lang, Record<string, string>>;

    const esKeys = Object.keys(dicts.es).sort();
    expect(esKeys.length).toBeGreaterThan(250);
    for (const lang of SUPPORTED_LANGS) {
      expect(dicts[lang]['brand.name']).toBe('Foliario');
      expect(dicts[lang]['brand.tagline']).toContain('Foliario');
    }

    for (const lang of SUPPORTED_LANGS) {
      expect(Object.keys(dicts[lang]).sort(), `Key parity failed for ${lang}`).toEqual(esKeys);
      for (const k of esKeys) {
        expect(dicts[lang][k].trim().length, `Empty string at ${lang}.${k}`).toBeGreaterThan(0);
      }
    }
  });

  it('verifies every i18n key referenced in src/ exists in dictionaries (no broken keys)', async () => {
    const es = await loadDictionary('es');
    const validKeys = new Set(Object.keys(es));
    const directCallRe = /\b(?:t|tEs|bi|biHtml|biText)\(\s*(?:[a-zA-Z0-9_.]+\s*,\s*)?['"]([a-z][a-zA-Z0-9_.-]+)['"]\s*\)/g;
    const keyPropRe = /\b(?:titleKey|hintKey|buttonLabelKey|triggerLabelKey|setErrorKey|setLocalErr|setErrKey)\s*(?:=|:|\()\s*['"]([a-z][a-zA-Z0-9_.-]+)['"]/g;

    for (const file of walk(path.resolve('src'))) {
      if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
      const src = fs.readFileSync(file, 'utf8');
      for (const re of [directCallRe, keyPropRe]) {
        for (const m of src.matchAll(re)) {
          const key = m[1];
          expect(validKeys.has(key), `Missing i18n key "${key}" referenced in ${file}`).toBe(true);
        }
      }
    }
  });

  it('enforces 200-line limit on every TS/TSX file in src/ and worker/', () => {
    for (const root of ['src', 'worker']) {
      for (const file of walk(path.resolve(root))) {
        if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
        const lines = fs.readFileSync(file, 'utf8').split('\n').length;
        expect(lines, `${file} has ${lines} lines (limit 200)`).toBeLessThanOrEqual(200);
      }
    }
  });

  it('forbids system emojis in src/ and content/', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    const files = [...walk(path.resolve('src')), ...walk(path.resolve('content'))];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(emojiRe.test(content), `Found system emoji in ${file}`).toBe(false);
    }
  });

  it('enforces logical CSS properties for RTL readiness', () => {
    const physicalRe =
      /\b(margin-left|margin-right|padding-left|padding-right|border-left|border-right)\s*:|text-align\s*:\s*(left|right)\b/;
    for (const file of walk(path.resolve('src/styles'))) {
      if (!file.endsWith('.css')) continue;
      const css = fs.readFileSync(file, 'utf8');
      expect(physicalRe.test(css), `Physical CSS property found in ${file}`).toBe(false);
    }
  });

  it('keeps technical jargon out of everyday user screens and inside the NGO technical block', async () => {
    const jargonRe = /AES-256-GCM|PBKDF2|IndexedDB|Zero-PII|Cache API|\.foliario|\.solicarta|Web Crypto/i;
    for (const lang of SUPPORTED_LANGS) {
      const dict = await loadDictionary(lang);
      for (const [key, val] of Object.entries(dict)) {
        if (key.startsWith('about.tech.')) continue;
        expect(jargonRe.test(val), `Technical jargon found in ${lang}.${key}: ${val}`).toBe(false);
      }
      const techBlock = [
        dict['about.tech.crypto'],
        dict['about.tech.storage'],
        dict['about.tech.telemetry'],
        dict['about.tech.license']
      ].join(' ');
      expect(techBlock).toContain('AES-256-GCM');
      expect(techBlock).toContain('IndexedDB');
      expect(techBlock).toContain('Zero-PII');
      expect(techBlock).toContain('MIT');
    }
  });

  it('centralizes project contacts and lazy-loads AboutModal', () => {
    expect(PROJECT_CONTACT.email).toBe('semyonsychov@gmail.com');
    expect(PROJECT_CONTACT.repoUrl).toContain('github.com/phenomenalistic/SoliCarta');
    expect(PROJECT_CONTACT.ngoReviewUrl).toContain('docs/NGO_VERIFICATION.md');
    expect(getAuthorMailto()).toBe('mailto:semyonsychov@gmail.com?subject=Foliario');

    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    expect(appSrc).toContain("lazy(() => import('./modules/about/AboutModal'))");
  });

  it('ships hardened CSP in public/_headers and accurate legal/security copy across all 6 languages', async () => {
    const headers = fs.readFileSync(path.resolve('public/_headers'), 'utf8');
    expect(headers).toContain("Content-Security-Policy:");
    expect(headers).toContain("default-src 'self'");
    expect(headers).toContain("script-src 'self'");
    expect(headers).toContain("img-src 'self' blob: data:");
    expect(headers).toContain("frame-ancestors 'none'");

    const es = await loadDictionary('es');
    const ru = await loadDictionary('ru');
    expect(es['case.doc.cita']).toBe('Cita previa OAR confirmada');
    expect(es['case.ground.political']).toContain('postura contra la guerra');
    expect(ru['pwa.update.message']).not.toContain('карточек');

    for (const lang of SUPPORTED_LANGS) {
      const dict = await loadDictionary(lang);
      expect(dict['case.vault.pinPlaceholder']).not.toMatch(/4[–-]8/);
      expect(dict['case.genderPref.female']).not.toMatch(/гарантия ЕС|EU safeguard|garantía UE|garantie UE|гарантія ЄС/i);
      expect(dict['case.genderPref.male']).not.toMatch(/гарантия ЕС|EU safeguard|garantía UE|garantie UE|гарантія ЄС/i);
      expect(dict['case.export.backupHint']).not.toMatch(/невозможно открыть|неможливо відкрити/i);
    }
  });

  it('enforces Pure Editorial Folio v3.3 design invariants (0 side bars, 0 radius > 2px, 0 sidebar, 18mm A4, clean 5-step names)', async () => {
    const cssFiles = [
      ...walk(path.resolve('src/styles')).filter((f) => f.endsWith('.css')),
      path.resolve('src/modules/case-builder/htmlExportParts.ts')
    ];
    for (const file of cssFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(/border-inline-start\s*:\s*[234]px/.test(content), `Side accent bar in ${file}`).toBe(false);
      expect(
        /\b(margin-left|margin-right|padding-left|padding-right|border-left|border-right)\s*:|text-align\s*:\s*(left|right)\b/.test(content),
        `Physical CSS property in ${file}`
      ).toBe(false);
      for (const m of content.matchAll(/border-radius\s*:\s*([^;}\n]+)/g)) {
        const val = m[1].trim();
        const allowed = val === '0' || val === '0px' || val === '2px' || val === '50%' || val === 'var(--radius-none)' || val === 'var(--radius-sharp)';
        expect(allowed, `Disallowed border-radius "${val}" in ${file}`).toBe(true);
      }
      for (const m of content.matchAll(/box-shadow\s*:\s*([^;}\n]+)/g)) {
        expect(file.endsWith('app.css') && m[1].trim() === 'var(--shadow-popover)', `Disallowed box-shadow in ${file}`).toBe(true);
      }
    }

    const caseCss = fs.readFileSync(path.resolve('src/styles/case.css'), 'utf8');
    expect(caseCss).toContain('grid-template-columns: 220px minmax(0, 560px)');
    expect(caseCss).toContain('column-gap: 72px');
    expect(caseCss).toContain('.metric-stipple');
    expect(caseCss).toContain('.editorial-note');
    expect(caseCss).toContain('.editorial-howto');
    expect(caseCss).toContain('margin: 18mm 18mm 20mm 18mm');

    const wizardHeader = fs.readFileSync(path.resolve('src/modules/case-builder/CaseWizardHeader.tsx'), 'utf8');
    expect(wizardHeader).not.toContain('CaseWizardSidebar');

    for (const lang of SUPPORTED_LANGS) {
      const dict = await loadDictionary(lang);
      for (const s of [1, 2, 3, 4, 5]) {
        expect(dict[`case.steps.${s}`]).not.toMatch(/^\d+\./);
      }
    }
  });

  it('enforces Sprint 17 polish invariants (native #FFFFFF theme, micro-line stipple, solid IconUnlock, header icon & compact nav)', () => {
    const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
    expect(indexHtml).toContain('<meta name="theme-color" content="#FFFFFF" />');

    const manifest = JSON.parse(fs.readFileSync(path.resolve('public/manifest.webmanifest'), 'utf8')) as {
      theme_color: string;
      background_color: string;
    };
    expect(manifest.theme_color).toBe('#FFFFFF');
    expect(manifest.background_color).toBe('#FFFFFF');

    const tokensCss = fs.readFileSync(path.resolve('src/styles/tokens.css'), 'utf8');
    expect(tokensCss).toContain('#FAF9F6');
    expect(tokensCss).toContain('repeating-linear-gradient(90deg');
    expect(tokensCss).toContain('repeating-linear-gradient(0deg');

    const htmlParts = fs.readFileSync(path.resolve('src/modules/case-builder/htmlExportParts.ts'), 'utf8');
    expect(htmlParts).toContain('repeating-linear-gradient(90deg,transparent 0px,transparent 2px,#FAF9F6 2px,#FAF9F6 3px)');
    expect(htmlParts).not.toContain('radial-gradient');

    for (const cssFile of walk(path.resolve('src/styles')).filter((f) => f.endsWith('.css'))) {
      expect(fs.readFileSync(cssFile, 'utf8'), `radial-gradient left in ${cssFile}`).not.toContain('radial-gradient');
    }

    const iconsSrc = fs.readFileSync(path.resolve('src/ui/Icons.tsx'), 'utf8');
    expect(iconsSrc).toMatch(/export const IconUnlock[\s\S]*?<SolidSvg/);
    expect(iconsSrc).toMatch(/export const IconUnlock[\s\S]*?strokeWidth=\{2\}/);

    const headerSrc = fs.readFileSync(path.resolve('src/modules/case-builder/CaseWizardHeader.tsx'), 'utf8');
    expect(headerSrc).toContain('<IconBrand size={20} />');
    expect(headerSrc).not.toContain('case.savedShort');
    expect(headerSrc).toContain('saveError');
    expect(headerSrc).toContain('case.retrySave');

    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    expect(appSrc).toContain('<IconBrand size={20} />');
    expect(appSrc).not.toContain('brand-rule');

    const builderSrc = fs.readFileSync(path.resolve('src/modules/case-builder/CaseBuilder.tsx'), 'utf8');
    expect(builderSrc).toContain("t(lang, 'case.nav.prev')");
    expect(builderSrc).toContain("t(lang, 'case.nav.next')");
    expect(builderSrc).not.toContain("case.nav.next')}:");

    const caseCss = fs.readFileSync(path.resolve('src/styles/case.css'), 'utf8');
    expect(caseCss).toMatch(/\.wizard-footer-nav\s*\{[^}]*flex-wrap:\s*nowrap/);

    const aboutSrc = fs.readFileSync(path.resolve('src/modules/about/AboutModal.tsx'), 'utf8');
    expect(aboutSrc).toContain("t(lang, 'about.telemetry.title')");
    const aboutCss = fs.readFileSync(path.resolve('src/styles/about.css'), 'utf8');
    expect(aboutCss).toMatch(/\.about-section-title\s*\{[^}]*font-size:\s*18px;[^}]*font-weight:\s*700/);
    expect(aboutCss).toMatch(/\.about-brand-pill\s*\{[^}]*border:\s*none;[^}]*background:\s*transparent/);
  });
});
