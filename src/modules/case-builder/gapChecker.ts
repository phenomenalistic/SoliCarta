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
  fieldId: string;
  titleKey: string;
  hintKey: string;
}

export interface GapAnalysis {
  gaps: CaseGap[];
  criticalCount: number;
  warningCount: number;
  filledSections: number;
  totalSections: number;
  scorePct: number;
}

function strictUtcDate(year: number, month: number, day: number): number | null {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }
  return d.getTime();
}

export function parsePartialDateMs(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const isoFull = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoFull) {
    return strictUtcDate(Number(isoFull[1]), Number(isoFull[2]), Number(isoFull[3]));
  }
  const euFull = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(trimmed);
  if (euFull) {
    return strictUtcDate(Number(euFull[3]), Number(euFull[2]), Number(euFull[1]));
  }
  const isoYm = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (isoYm) {
    return strictUtcDate(Number(isoYm[1]), Number(isoYm[2]), 15);
  }
  const euMy = /^(\d{2})\.(\d{4})$/.exec(trimmed);
  if (euMy) {
    return strictUtcDate(Number(euMy[2]), Number(euMy[1]), 15);
  }
  const yearOnly = /^(\d{4})$/.exec(trimmed);
  if (yearOnly) {
    return strictUtcDate(Number(yearOnly[1]), 6, 15);
  }
  return null;
}

export function isValidPartialDate(raw: string): boolean {
  return parsePartialDateMs(raw) !== null;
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

export function getSectionCompletion(data: OarCaseData, criticalCount: number): [boolean, boolean, boolean, boolean, boolean] {
  const s1 = Boolean(data.profile.nationality.trim());
  const s2 =
    data.grounds.categories.length > 0 &&
    Boolean(data.grounds.stateProtectionTried) &&
    data.grounds.returnFearDetails.trim().length >= 15;
  const s3 = data.incidents.length > 0;
  const statuses = Object.values(data.evidence);
  const s4 =
    statuses.some((v) => v === 'have' || v === 'can_get') ||
    data.attachments.length > 0 ||
    data.missingEvidenceReason.trim().length >= 15;
  const s5 = s1 && s2 && s3 && s4 && criticalCount === 0;
  return [s1, s2, s3, s4, s5];
}

function computeFilledScorePct(data: OarCaseData, gaps: CaseGap[]): number {
  const p = data.profile;
  const g = data.grounds;
  const statuses = Object.values(data.evidence);
  const hasGap = (code: string) => gaps.some((item) => item.code === code);
  const hasAnyEvidence = statuses.some((st) => st === 'have') || data.attachments.length > 0;

  const milestones = [
    Boolean(p.nationality.trim()),
    Boolean(p.spainEntryDate.trim()),
    Boolean(p.notificationAddress.trim() || p.cityInSpain.trim()),
    g.categories.length > 0,
    Boolean(g.stateProtectionTried) && g.stateProtectionDetails.trim().length >= 15,
    g.returnFearDetails.trim().length >= 15,
    g.internalFlightReason.trim().length >= 15,
    data.incidents.length > 0 && data.incidents.every((inc) => Boolean(inc.date.trim())),
    data.incidents.length > 0 &&
      data.incidents.every((inc) => inc.facts.trim().length >= 25 && Boolean(inc.place.trim())) &&
      data.incidents.some((inc) => Boolean(inc.policeResponse.trim())),
    (hasAnyEvidence || data.missingEvidenceReason.trim().length >= 15) &&
      !hasGap('missing_evidence_unexplained')
  ];

  const done = milestones.filter(Boolean).length;
  return Math.round((done / milestones.length) * 100);
}

export function analyzeCaseGaps(data: OarCaseData, nowMs = Date.now()): GapAnalysis {
  const gaps: CaseGap[] = [];
  const check = (failed: boolean, gap: CaseGap) => {
    if (failed) gaps.push(gap);
  };

  evaluateProfileGaps(data, check, parsePartialDateMs, nowMs);
  evaluateGroundsGaps(data, check);
  evaluateIncidentGaps(data, check, parsePartialDateMs);
  evaluateEvidenceGaps(data, check);

  const criticalCount = gaps.filter((g) => g.severity === 'critical').length;
  const warningCount = gaps.filter((g) => g.severity === 'warning').length;
  const sectionFlags = getSectionCompletion(data, criticalCount);
  const filledSections = sectionFlags.filter(Boolean).length;
  const scorePct = computeFilledScorePct(data, gaps);

  return {
    gaps,
    criticalCount,
    warningCount,
    filledSections,
    totalSections: 5,
    scorePct
  };
}
