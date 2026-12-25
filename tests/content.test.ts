import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DICTIONARIES, OFFICER_REPLIES, SCENARIOS } from '../src/engine/content';

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

describe('SoliCarta Quality Gates', () => {
  it('enforces 100% i18n key parity across es, ru, en', () => {
    const esKeys = Object.keys(DICTIONARIES.es).sort();
    expect(Object.keys(DICTIONARIES.ru).sort()).toEqual(esKeys);
    expect(Object.keys(DICTIONARIES.en).sort()).toEqual(esKeys);
  });

  it('validates all scenario links, cards, and officer replies', () => {
    const keys = new Set(Object.keys(DICTIONARIES.es));
    for (const sc of SCENARIOS) {
      expect(keys.has(sc.titleKey), sc.titleKey).toBe(true);
      expect(keys.has(sc.subtitleKey), sc.subtitleKey).toBe(true);
      expect(sc.steps[sc.startStep]).toBeDefined();
      for (const step of Object.values(sc.steps)) {
        expect(keys.has(step.questionKey), step.questionKey).toBe(true);
        for (const opt of step.options) {
          expect(keys.has(opt.labelKey), opt.labelKey).toBe(true);
          if (opt.nextStep) expect(sc.steps[opt.nextStep]).toBeDefined();
          if (opt.nextCard) expect(sc.cards[opt.nextCard]).toBeDefined();
        }
      }
      for (const card of Object.values(sc.cards)) {
        for (const k of [card.titleKey, card.summaryKey, card.redFlagKey, card.requestKey, card.rightsKey]) {
          expect(keys.has(k), k).toBe(true);
        }
      }
    }
    for (const r of OFFICER_REPLIES) {
      expect(keys.has(r.labelKey), r.labelKey).toBe(true);
    }
  });

  it('enforces AGENTS.md 200-line limit on every src/ TS/TSX file', () => {
    for (const file of walk(path.resolve('src'))) {
      if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
      const lines = fs.readFileSync(file, 'utf8').split('\n').length;
      expect(lines, `${file} has ${lines} lines (limit 200)`).toBeLessThanOrEqual(200);
    }
  });

  it('forbids system emojis in src/ and scenario definitions', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    const files = [...walk(path.resolve('src')), ...walk(path.resolve('content/scenarios'))];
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
    const allowedAcronyms = new Set(['LGTBI', 'LGTBIFOBIA']);
    for (const sc of SCENARIOS) {
      for (const card of Object.values(sc.cards)) {
        for (const key of [card.titleKey, card.summaryKey, card.redFlagKey, card.requestKey]) {
          const text = DICTIONARIES.es[key];
          const matches = (text.match(shoutingWordRe) ?? []).filter((w) => !allowedAcronyms.has(w));
          expect(matches, `Unexpected ALL-CAPS in es.${key}: ${matches.join(', ')}`).toEqual([]);
        }
      }
    }
  });
});
