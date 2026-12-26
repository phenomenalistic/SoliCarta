import {
  evaluateEvidenceGaps,
  evaluateGroundsGaps,
  evaluateIncidentGaps,
  evaluateProfileGaps
} from './gapRules';
import type { Incident, OarCaseData } from './schema';

export type GapSeverity = 'critical' | 'warning';
export type WizardStep = 1 | 2 | 3 | 4 | 5;

export interface CaseGap {
  code: string;
  severity: GapSeverity;
  step: WizardStep;
  titleKey: string;
  hintKey: string;
}

export interface GapAnalysis {
  gaps: CaseGap[];
  criticalCount: number;
  warningCount: number;
  scorePct: number;
}

export function parsePartialDateMs(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const full = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (full) {
    const ms = Date.UTC(Number(full[1]), Number(full[2]) - 1, Number(full[3]));
    return Number.isFinite(ms) ? ms : null;
  }
  const ym = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (ym) {
    const ms = Date.UTC(Number(ym[1]), Number(ym[2]) - 1, 15);
    return Number.isFinite(ms) ? ms : null;
  }
  const y = /^(\d{4})$/.exec(trimmed);
  if (y) {
    const ms = Date.UTC(Number(y[1]), 5, 15);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

export function sortIncidentsChronologically(incidents: Incident[]): Incident[] {
  return [...incidents].sort((a, b) => {
    const msA = parsePartialDateMs(a.date);
    const msB = parsePartialDateMs(b.date);
    if (msA === null && msB === null) return 0;
    if (msA === null) return 1;
    if (msB === null) return -1;
    return msA - msB;
  });
}

export function analyzeCaseGaps(data: OarCaseData, nowMs = Date.now()): GapAnalysis {
  const gaps: CaseGap[] = [];
  let totalChecks = 0;

  const check = (failed: boolean, gap: CaseGap) => {
    totalChecks += 1;
    if (failed) gaps.push(gap);
  };

  evaluateProfileGaps(data, check, parsePartialDateMs, nowMs);
  evaluateGroundsGaps(data, check);
  evaluateIncidentGaps(data, check, parsePartialDateMs);
  evaluateEvidenceGaps(data, check);

  const criticalCount = gaps.filter((g) => g.severity === 'critical').length;
  const warningCount = gaps.filter((g) => g.severity === 'warning').length;
  const passed = Math.max(0, totalChecks - gaps.length);
  const scorePct = totalChecks > 0 ? Math.round((passed / totalChecks) * 100) : 0;

  return { gaps, criticalCount, warningCount, scorePct };
}
