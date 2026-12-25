import { SCENARIOS, t, tEs } from './content';
import type { Lang, Scenario } from './schema';

export interface SearchHit {
  id: string;
  scenario: Scenario;
  kind: 'scenario' | 'option';
  title: string;
  subtitle: string;
  matchedFact?: string;
  stepPath: string[];
  directCardId?: string;
  score: number;
}

export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .normalize('NFD')
    .replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1')
    .normalize('NFC')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenMatches(haystack: string, words: string[], tok: string): boolean {
  if (haystack.includes(tok)) return true;
  if (tok.startsWith('ال') && tok.length >= 5) {
    const bare = tok.slice(2);
    if (words.some((w) => w.startsWith(bare) || (w.startsWith('ال') && w.slice(2).startsWith(bare)))) return true;
  }
  if (tok.length >= 6) {
    const stem = tok.slice(0, tok.length >= 7 ? -2 : -1);
    if (stem.length >= 5 && words.some((w) => w.startsWith(stem))) return true;
  }
  return false;
}

function matchTokens(haystack: string, tokens: string[]): boolean {
  if (!haystack) return false;
  const words = haystack.split(' ');
  return tokens.every((tok) => tokenMatches(haystack, words, tok));
}

function scoreField(normField: string, normQuery: string, tokens: string[], weight: number): number {
  if (!normField) return 0;
  if (normField === normQuery) return weight * 4;
  if (normField.startsWith(normQuery)) return weight * 3;
  const words = normField.split(' ');
  if (words.includes(normQuery)) return Math.round(weight * 2.5);
  if (normField.includes(normQuery)) return weight * 2;
  if (tokens.every((tok) => words.some((w) => w.startsWith(tok)))) return Math.round(weight * 1.5);
  return matchTokens(normField, tokens) ? weight : 0;
}

function collectChipLabels(scenario: Scenario, stepId: string | undefined, lang: Lang): string[] {
  const step = stepId ? scenario.steps[stepId] : undefined;
  return step?.kind === 'chips' ? step.chips.map((c) => t(lang, c.labelKey)) : [];
}

function findMatchedFact(facts: string[], tokens: string[]): string | undefined {
  return facts.find((label) => {
    const norm = normalizeSearchText(label);
    return tokens.some((tok) => tokenMatches(norm, norm.split(' '), tok));
  });
}

export function searchEmergencyScenarios(
  query: string,
  lang: Lang,
  scenarios: Scenario[] = SCENARIOS
): SearchHit[] {
  const normQuery = normalizeSearchText(query);
  const tokens = normQuery ? normQuery.split(' ').filter(Boolean) : [];
  if (tokens.length === 0) return [];
  const hits: SearchHit[] = [];

  for (const sc of scenarios) {
    const scTitle = t(lang, sc.titleKey);
    const scSubtitle = t(lang, sc.subtitleKey);
    const normTitle = normalizeSearchText(scTitle);
    const normSubtitle = normalizeSearchText(scSubtitle);
    const normScKw = sc.keywordsKey ? normalizeSearchText(t(lang, sc.keywordsKey)) : '';
    const startStep = sc.steps[sc.startStep];

    if (startStep?.kind === 'choice') {
      const optionHits: SearchHit[] = [];
      for (const opt of startStep.options) {
        const optLabel = t(lang, opt.labelKey);
        const normOpt = normalizeSearchText(optLabel);
        const normKw = opt.keywordsKey ? normalizeSearchText(t(lang, opt.keywordsKey)) : '';
        const normEs =
          lang === 'es'
            ? ''
            : normalizeSearchText(`${tEs(opt.labelKey)} ${opt.keywordsKey ? tEs(opt.keywordsKey) : ''}`);
        const chipLabels = collectChipLabels(sc, opt.nextStep, lang);
        const normChips = normalizeSearchText(chipLabels.join(' '));
        const combined = `${normOpt} ${normKw} ${normChips} ${normTitle} ${normSubtitle} ${normScKw} ${normEs}`;
        if (!matchTokens(combined, tokens)) continue;

        const ownScore =
          scoreField(normOpt, normQuery, tokens, 120) +
          scoreField(normKw, normQuery, tokens, 105) +
          scoreField(normChips, normQuery, tokens, 65) +
          scoreField(normEs, normQuery, tokens, 55);
        const directScore =
          ownScore +
          scoreField(normTitle, normQuery, tokens, 35) +
          scoreField(normSubtitle, normQuery, tokens, 20) +
          scoreField(normScKw, normQuery, tokens, 15);
        const matchedFact =
          scoreField(normOpt, normQuery, tokens, 1) === 0 &&
          scoreField(normKw, normQuery, tokens, 1) === 0
            ? findMatchedFact(chipLabels, tokens)
            : undefined;

        optionHits.push({
          id: `${sc.id}:${opt.labelKey}`,
          scenario: sc,
          kind: 'option',
          title: optLabel,
          subtitle: matchedFact ? `${scTitle} · ${matchedFact}` : scTitle,
          matchedFact,
          stepPath: opt.nextStep ? [sc.startStep, opt.nextStep] : [sc.startStep],
          directCardId: opt.nextCard,
          score: directScore
        });
      }

      const scDirectMatch = matchTokens(`${normTitle} ${normSubtitle} ${normScKw}`, tokens);
      if (scDirectMatch) {
        hits.push({
          id: sc.id,
          scenario: sc,
          kind: 'scenario',
          title: scTitle,
          subtitle: scSubtitle,
          stepPath: [sc.startStep],
          score:
            scoreField(normTitle, normQuery, tokens, 110) +
            scoreField(normSubtitle, normQuery, tokens, 75) +
            scoreField(normScKw, normQuery, tokens, 60)
        });
      }
      for (const oh of optionHits) {
        if (oh.score >= 55 || Boolean(oh.matchedFact) || !scDirectMatch) hits.push(oh);
      }
    } else {
      const chipLabels = collectChipLabels(sc, sc.startStep, lang);
      const normChips = normalizeSearchText(`${startStep ? t(lang, startStep.questionKey) : ''} ${chipLabels.join(' ')}`);
      if (!matchTokens(`${normTitle} ${normSubtitle} ${normScKw} ${normChips}`, tokens)) continue;
      const matchedFact =
        scoreField(`${normTitle} ${normSubtitle}`, normQuery, tokens, 1) === 0
          ? findMatchedFact(chipLabels, tokens)
          : undefined;
      hits.push({
        id: sc.id,
        scenario: sc,
        kind: 'scenario',
        title: scTitle,
        subtitle: matchedFact ? `${scSubtitle} · ${matchedFact}` : scSubtitle,
        matchedFact,
        stepPath: [sc.startStep],
        score:
          scoreField(normTitle, normQuery, tokens, 115) +
          scoreField(normSubtitle, normQuery, tokens, 80) +
          scoreField(normScKw, normQuery, tokens, 70) +
          scoreField(normChips, normQuery, tokens, 60)
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 8);
}
