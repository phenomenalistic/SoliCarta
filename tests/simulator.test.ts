import { describe, expect, it } from 'vitest';
import { composeBridgeCard, composeScenarioCard } from '../src/engine/composer';
import { BRIDGE_CONFIG, SCENARIOS, tEs } from '../src/engine/content';

describe('Zero Dead-End Path Simulator', () => {
  it('simulates every path of all 6 scenarios in <= 4 taps with valid Spanish cards', () => {
    let totalPaths = 0;

    for (const sc of SCENARIOS) {
      const walkStep = (stepId: string, tapsFromHome: number, visited: Set<string>) => {
        expect(visited.has(stepId), `Cycle detected in ${sc.id}:${stepId}`).toBe(false);
        expect(tapsFromHome, `Too many taps in ${sc.id}:${stepId}`).toBeLessThanOrEqual(4);
        const step = sc.steps[stepId];
        expect(step).toBeDefined();
        const nextVisited = new Set(visited);
        nextVisited.add(stepId);

        if (step.kind === 'choice') {
          for (const opt of step.options) {
            if (opt.nextStep) {
              walkStep(opt.nextStep, tapsFromHome + 1, nextVisited);
            } else if (opt.nextCard) {
              const card = composeScenarioCard(sc.cards[opt.nextCard], [], []);
              expect(tEs(card.titleKey).length).toBeGreaterThan(5);
              expect(tEs(card.requestKey).length).toBeGreaterThan(10);
              totalPaths += 1;
            }
          }
        } else {
          const base = sc.cards[step.nextCard];
          expect(base).toBeDefined();
          // 0-chip fast skip path
          const emptyCard = composeScenarioCard(base, step.chips, []);
          expect(tEs(emptyCard.titleKey).length).toBeGreaterThan(5);
          expect(emptyCard.factKeys).toEqual([]);
          // All-chips escalated path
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
          totalPaths += 1;
        }
      };

      walkStep(sc.startStep, 1, new Set());
    }

    expect(totalPaths).toBeGreaterThanOrEqual(10);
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
