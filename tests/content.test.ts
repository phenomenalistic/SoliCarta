import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getOfficerNoteKey } from '../src/engine/composer';
import {
  BRIDGE_CONFIG,
  isDictLoaded,
  loadDictionary,
  OFFICER_REPLIES,
  SCENARIOS,
  tEs
} from '../src/engine/content';
import { getAuthorMailto, PROJECT_CONTACT } from '../src/config/contact';
import { SUPPORTED_LANGS } from '../src/engine/lang';
import type { Lang } from '../src/engine/schema';

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

describe('SoliCarta Quality Gates', () => {
  it('keeps es.json static and lazy-loads inactive UI dictionaries via dynamic import', () => {
    expect(isDictLoaded('es')).toBe(true);
    const contentSrc = fs.readFileSync(path.resolve('src/engine/content.ts'), 'utf8');
    for (const lang of ['ar', 'en', 'fr', 'ru', 'uk']) {
      expect(contentSrc).not.toMatch(new RegExp(`^import\\s+.*${lang}\\.json`, 'm'));
      expect(contentSrc).toContain(`import('../../content/i18n/${lang}.json')`);
    }
  });

  it('enforces 100% i18n key parity across all 6 languages (ar, en, es, fr, ru, uk)', async () => {
    const dicts = Object.fromEntries(
      await Promise.all(SUPPORTED_LANGS.map(async (lang) => [lang, await loadDictionary(lang)] as const))
    ) as Record<Lang, Record<string, string>>;

    const esKeys = Object.keys(dicts.es).sort();
    expect(esKeys.length).toBeGreaterThan(750);

    for (const lang of SUPPORTED_LANGS) {
      expect(Object.keys(dicts[lang]).sort(), `Key parity failed for ${lang}`).toEqual(esKeys);
      for (const k of esKeys) {
        expect(dicts[lang][k].trim().length, `Empty string at ${lang}.${k}`).toBeGreaterThan(0);
      }
    }
  });

  it('provides a neutral ES-navigator card header and forbids language-barrier phrasing across all ES cards', async () => {
    const es = await loadDictionary('es');
    expect(getOfficerNoteKey('es')).toBe('card.officerNoteEs');
    for (const nonEs of ['ar', 'en', 'fr', 'ru', 'uk'] as const) {
      expect(getOfficerNoteKey(nonEs)).toBe('card.officerNote');
    }

    const forbidden = ['no domina el español', 'no habla español', 'barrera de idioma'];
    const keysToCheck = new Set<string>(['card.officerNoteEs']);

    for (const sc of SCENARIOS) {
      for (const card of Object.values(sc.cards)) {
        keysToCheck.add(card.titleKey);
        keysToCheck.add(card.summaryKey);
        keysToCheck.add(card.redFlagKey);
        keysToCheck.add(card.requestKey);
        keysToCheck.add(card.rightsKey);
      }
      for (const step of Object.values(sc.steps)) {
        if (step.kind === 'chips') {
          for (const chip of step.chips) {
            keysToCheck.add(chip.factKey);
            if (chip.extraRequestKey) keysToCheck.add(chip.extraRequestKey);
          }
        }
      }
    }
    for (const rec of BRIDGE_CONFIG.recipients) keysToCheck.add(rec.summaryKey);

    for (const key of keysToCheck) {
      const low = es[key].toLowerCase();
      for (const phrase of forbidden) {
        expect(low, `Language-barrier phrase "${phrase}" leaked in es.${key}`).not.toContain(phrase);
      }
    }
  });

  it('validates all 6 scenarios (29 branches), keywords, chips, bridge config, and officer replies', async () => {
    expect(SCENARIOS.length).toBe(6);
    const totalCards = SCENARIOS.reduce((sum, sc) => sum + Object.keys(sc.cards).length, 0);
    expect(totalCards).toBe(29);

    const es = await loadDictionary('es');
    const keys = new Set(Object.keys(es));

    for (const sc of SCENARIOS) {
      expect(keys.has(sc.titleKey), sc.titleKey).toBe(true);
      expect(keys.has(sc.subtitleKey), sc.subtitleKey).toBe(true);
      if (sc.keywordsKey) expect(keys.has(sc.keywordsKey), sc.keywordsKey).toBe(true);
      expect(sc.steps[sc.startStep]).toBeDefined();

      for (const step of Object.values(sc.steps)) {
        expect(keys.has(step.questionKey), step.questionKey).toBe(true);
        if (step.kind === 'choice') {
          for (const opt of step.options) {
            expect(keys.has(opt.labelKey), opt.labelKey).toBe(true);
            if (opt.keywordsKey) expect(keys.has(opt.keywordsKey), opt.keywordsKey).toBe(true);
            if (opt.nextStep) expect(sc.steps[opt.nextStep]).toBeDefined();
            if (opt.nextCard) expect(sc.cards[opt.nextCard]).toBeDefined();
          }
        } else {
          expect(keys.has(step.hintKey), step.hintKey).toBe(true);
          expect(sc.cards[step.nextCard], step.nextCard).toBeDefined();
          for (const chip of step.chips) {
            expect(keys.has(chip.labelKey), chip.labelKey).toBe(true);
            expect(keys.has(chip.factKey), chip.factKey).toBe(true);
            if (chip.extraRequestKey) expect(keys.has(chip.extraRequestKey), chip.extraRequestKey).toBe(true);
          }
        }
      }

      for (const card of Object.values(sc.cards)) {
        for (const k of [card.titleKey, card.summaryKey, card.redFlagKey, card.requestKey, card.rightsKey]) {
          expect(keys.has(k), k).toBe(true);
        }
      }
    }

    for (const r of OFFICER_REPLIES) expect(keys.has(r.labelKey), r.labelKey).toBe(true);
    for (const rec of BRIDGE_CONFIG.recipients) {
      expect(keys.has(rec.labelKey)).toBe(true);
      expect(keys.has(rec.summaryKey)).toBe(true);
      expect(keys.has(rec.rightsKey)).toBe(true);
    }
    for (const need of BRIDGE_CONFIG.needs) {
      expect(keys.has(need.labelKey)).toBe(true);
      expect(keys.has(need.factKey)).toBe(true);
      expect(keys.has(need.requestKey)).toBe(true);
    }
    for (const urg of BRIDGE_CONFIG.urgencies) {
      expect(keys.has(urg.labelKey)).toBe(true);
      expect(keys.has(urg.redFlagKey)).toBe(true);
    }
  });

  it('enforces AGENTS.md 200-line limit on every src/ TS/TSX file', () => {
    for (const file of walk(path.resolve('src'))) {
      if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
      const lines = fs.readFileSync(file, 'utf8').split('\n').length;
      expect(lines, `${file} has ${lines} lines (limit 200)`).toBeLessThanOrEqual(200);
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

  it('enforces diplomatic Layer 1 Spanish tone without SHOUTING CAPS', () => {
    const shoutingWordRe = /\b[A-ZÁÉÍÓÚÑ]{5,}\b/g;
    const allowedAcronyms = new Set(['LGTBI', 'LGTBIFOBIA', 'DASE']);
    const esKeysToCheck = new Set<string>(['card.officerNote', 'card.officerNoteEs']);

    for (const sc of SCENARIOS) {
      for (const card of Object.values(sc.cards)) {
        esKeysToCheck.add(card.titleKey);
        esKeysToCheck.add(card.summaryKey);
        esKeysToCheck.add(card.redFlagKey);
        esKeysToCheck.add(card.requestKey);
      }
      for (const step of Object.values(sc.steps)) {
        if (step.kind === 'chips') {
          for (const chip of step.chips) {
            esKeysToCheck.add(chip.factKey);
            if (chip.extraRequestKey) esKeysToCheck.add(chip.extraRequestKey);
          }
        }
      }
    }
    for (const rec of BRIDGE_CONFIG.recipients) esKeysToCheck.add(rec.summaryKey);
    for (const need of BRIDGE_CONFIG.needs) {
      esKeysToCheck.add(need.factKey);
      esKeysToCheck.add(need.requestKey);
    }
    for (const urg of BRIDGE_CONFIG.urgencies) esKeysToCheck.add(urg.redFlagKey);

    for (const key of esKeysToCheck) {
      const text = tEs(key);
      const matches = (text.match(shoutingWordRe) ?? []).filter((w) => !allowedAcronyms.has(w));
      expect(matches, `Unexpected ALL-CAPS in es.${key}: ${matches.join(', ')}`).toEqual([]);
    }
  });

  it('keeps technical jargon out of everyday user screens and inside the NGO technical block', async () => {
    const jargonRe = /AES-256-GCM|PBKDF2|IndexedDB|Zero-PII|Cache API|\.solicarta|Web Crypto/i;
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
    expect(getAuthorMailto()).toContain('mailto:semyonsychov@gmail.com');

    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    expect(appSrc).toContain("lazy(() => import('./modules/about/AboutModal'))");
  });
});
