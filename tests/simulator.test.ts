import { describe, expect, it } from 'vitest';
import { composeBridgeCard, composeScenarioCard } from '../src/engine/composer';
import { BRIDGE_CONFIG, SCENARIOS, tEs } from '../src/engine/content';

const EXPECTED_BRANCH_COUNTS: Record<string, number> = {
  medical_triage: 8,
  medical_injury: 3,
  police_threats: 5,
  police_hate: 3,
  shelter_conflict: 4,
  docs_access: 6
};

describe('Zero Dead-End Path Simulator', () => {
  it('simulates all 29 branches of all 6 scenarios in <= 4 taps with valid Spanish cards', () => {
    let totalPaths = 0;

    for (const sc of SCENARIOS) {
      let scPaths = 0;
      const reachedCards = new Set<string>();

      const walkStep = (stepId: string, tapsToReachStep: number, visited: Set<string>) => {
        expect(visited.has(stepId), `Cycle detected in ${sc.id}:${stepId}`).toBe(false);
        const step = sc.steps[stepId];
        expect(step).toBeDefined();
        const nextVisited = new Set(visited);
        nextVisited.add(stepId);

        if (step.kind === 'choice') {
          for (const opt of step.options) {
            if (opt.nextStep) {
              walkStep(opt.nextStep, tapsToReachStep + 1, nextVisited);
            } else if (opt.nextCard) {
              const tapsToCard = tapsToReachStep + 1;
              expect(tapsToCard, `Too many taps in ${sc.id}:${opt.nextCard}`).toBeLessThanOrEqual(4);
              const card = composeScenarioCard(sc.cards[opt.nextCard], [], []);
              expect(tEs(card.titleKey).length).toBeGreaterThan(5);
              expect(tEs(card.requestKey).length).toBeGreaterThan(10);
              reachedCards.add(opt.nextCard);
              scPaths += 1;
              totalPaths += 1;
            }
          }
        } else {
          // 1 tap to open scenario + 1 tap to choose branch + 1 tap on "Show card" = 3 taps (<= 4)
          const tapsToCard = tapsToReachStep + 1;
          expect(tapsToCard, `Too many taps in ${sc.id}:${step.nextCard}`).toBeLessThanOrEqual(4);
          const base = sc.cards[step.nextCard];
          expect(base).toBeDefined();

          const emptyCard = composeScenarioCard(base, step.chips, []);
          expect(tEs(emptyCard.titleKey).length).toBeGreaterThan(5);
          expect(tEs(emptyCard.summaryKey).length).toBeGreaterThan(10);
          expect(tEs(emptyCard.redFlagKey).length).toBeGreaterThan(10);
          expect(tEs(emptyCard.requestKey).length).toBeGreaterThan(10);
          expect(tEs(emptyCard.rightsKey).length).toBeGreaterThan(10);
          expect(emptyCard.factKeys).toEqual([]);

          const fullCard = composeScenarioCard(
            base,
            step.chips,
            step.chips.map((c) => c.id)
          );
          expect(fullCard.factKeys.length).toBe(step.chips.length);
          const hasCriticalChip = step.chips.some((c) => c.elevatesTo === 'critical');
          if (hasCriticalChip) expect(fullCard.severity).toBe('critical');
          for (const k of fullCard.factKeys) expect(tEs(k).length).toBeGreaterThan(5);
          for (const k of fullCard.extraRequestKeys) expect(tEs(k).length).toBeGreaterThan(5);

          reachedCards.add(step.nextCard);
          scPaths += 1;
          totalPaths += 1;
        }
      };

      walkStep(sc.startStep, 1, new Set());
      expect(scPaths, `Unexpected branch count for ${sc.id}`).toBe(EXPECTED_BRANCH_COUNTS[sc.id]);
      expect(reachedCards.size, `Unreachable cards in ${sc.id}`).toBe(Object.keys(sc.cards).length);
    }

    expect(totalPaths).toBe(29);

    // Most dangerous branches must appear first in medical_triage
    const med = SCENARIOS.find((s) => s.id === 'medical_triage')!;
    const start = med.steps[med.startStep];
    expect(start.kind).toBe('choice');
    if (start.kind === 'choice') {
      expect(start.options.slice(0, 3).map((o) => o.nextStep)).toEqual([
        'chips_acute',
        'chips_allergy',
        'chips_pregnancy'
      ]);
    }
  });

  it('simulates all 60 Universal Bridge combinations with zero dead ends', () => {
    let count = 0;
    for (const rec of BRIDGE_CONFIG.recipients) {
      for (const need of BRIDGE_CONFIG.needs) {
        for (const urg of BRIDGE_CONFIG.urgencies) {
          const card = composeBridgeCard(BRIDGE_CONFIG, rec.id, [need.id], urg.id);
          expect(card.severity).toBe(urg.severity);
          expect(card.factKeys).toEqual([need.factKey]);
          expect(tEs(card.summaryKey).length).toBeGreaterThan(10);
          expect(tEs(card.requestKey).length).toBeGreaterThan(10);
          expect(tEs(card.redFlagKey).length).toBeGreaterThan(10);
          count += 1;
        }
      }
    }
    expect(count).toBe(60);
  });
});
