import { SCENARIOS, t } from './content';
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

function matchTokens(haystack: string, tokens: string[]): boolean {
  return tokens.every((tok) => haystack.includes(tok));
}

function scoreField(normField: string, normQuery: string, tokens: string[], weight: number): number {
  if (!normField) return 0;
  if (normField === normQuery) return weight * 4;
  if (normField.startsWith(normQuery)) return weight * 3;
  if (normField.includes(normQuery)) return weight * 2;
  const wordPrefix = tokens.every((tok) =>
    normField.split(' ').some((w) => w.startsWith(tok))
  );
  if (wordPrefix) return Math.round(weight * 1.5);
  return matchTokens(normField, tokens) ? weight : 0;
}

function collectChipLabels(scenario: Scenario, stepId: string | undefined, lang: Lang): string[] {
  if (!stepId) return [];
  const step = scenario.steps[stepId];
  if (!step || step.kind !== 'chips') return [];
  return step.chips.map((c) => t(lang, c.labelKey));
}

function findMatchedFact(facts: string[], tokens: string[]): string | undefined {
  return facts.find((label) => {
    const norm = normalizeSearchText(label);
    return tokens.some((tok) => norm.includes(tok));
  });
}

export function searchEmergencyScenarios(
  query: string,
  lang: Lang,
  scenarios: Scenario[] = SCENARIOS
): SearchHit[] {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return [];
  const tokens = normQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return [];

  const hits: SearchHit[] = [];

  for (const sc of scenarios) {
    const scTitle = t(lang, sc.titleKey);
    const scSubtitle = t(lang, sc.subtitleKey);
    const normTitle = normalizeSearchText(scTitle);
    const normSubtitle = normalizeSearchText(scSubtitle);
    const startStep = sc.steps[sc.startStep];

    if (startStep?.kind === 'choice') {
      const optionHits: SearchHit[] = [];
      for (const opt of startStep.options) {
        const optLabel = t(lang, opt.labelKey);
        const normOpt = normalizeSearchText(optLabel);
        const chipLabels = collectChipLabels(sc, opt.nextStep, lang);
        const normChips = normalizeSearchText(chipLabels.join(' '));
        const combined = `${normOpt} ${normTitle} ${normSubtitle} ${normChips}`;

        if (!matchTokens(combined, tokens)) continue;

        const directScore =
          scoreField(normOpt, normQuery, tokens, 120) +
          scoreField(normChips, normQuery, tokens, 65) +
          scoreField(normTitle, normQuery, tokens, 40) +
          scoreField(normSubtitle, normQuery, tokens, 25);

        const matchedFact =
          scoreField(normOpt, normQuery, tokens, 1) === 0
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

      const scBaseCombined = `${normTitle} ${normSubtitle}`;
      const scDirectMatch = matchTokens(scBaseCombined, tokens);
      if (scDirectMatch) {
        const scScore =
          scoreField(normTitle, normQuery, tokens, 110) +
          scoreField(normSubtitle, normQuery, tokens, 75);
        hits.push({
          id: sc.id,
          scenario: sc,
          kind: 'scenario',
          title: scTitle,
          subtitle: scSubtitle,
          stepPath: [sc.startStep],
          score: scScore
        });
      }

      for (const oh of optionHits) {
        const matchedOwnOption =
          scoreField(normalizeSearchText(oh.title), normQuery, tokens, 1) > 0 ||
          Boolean(oh.matchedFact);
        if (matchedOwnOption || !scDirectMatch) {
          hits.push(oh);
        }
      }
    } else {
      const chipLabels = collectChipLabels(sc, sc.startStep, lang);
      const question = startStep ? t(lang, startStep.questionKey) : '';
      const normChips = normalizeSearchText(`${question} ${chipLabels.join(' ')}`);
      const combined = `${normTitle} ${normSubtitle} ${normChips}`;
      if (!matchTokens(combined, tokens)) continue;

      const score =
        scoreField(normTitle, normQuery, tokens, 115) +
        scoreField(normSubtitle, normQuery, tokens, 80) +
        scoreField(normChips, normQuery, tokens, 60);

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
        score
      });
    }
  }

  return hits
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, 8);
}
