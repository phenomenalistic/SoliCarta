import type { Incident, OarCaseData } from './schema';

export type GapSeverity = 'critical' | 'warning';
export type WizardStep = 1 | 2 | 3 | 4;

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

export function analyzeCaseGaps(data: OarCaseData): GapAnalysis {
  const gaps: CaseGap[] = [];
  let totalChecks = 0;

  const check = (failed: boolean, gap: CaseGap) => {
    totalChecks += 1;
    if (failed) gaps.push(gap);
  };

  // Step 1: Profile & Spain arrival
  check(!data.profile.nationality.trim(), {
    code: 'missing_origin',
    severity: 'critical',
    step: 1,
    titleKey: 'case.gap.origin.title',
    hintKey: 'case.gap.origin.hint'
  });
  check(!data.profile.spainEntryDate.trim(), {
    code: 'missing_entry_date',
    severity: 'warning',
    step: 1,
    titleKey: 'case.gap.entryDate.title',
    hintKey: 'case.gap.entryDate.hint'
  });

  // Step 2: Geneva Convention grounds & falta de protección estatal
  check(data.grounds.categories.length === 0, {
    code: 'missing_grounds',
    severity: 'critical',
    step: 2,
    titleKey: 'case.gap.grounds.title',
    hintKey: 'case.gap.grounds.hint'
  });
  const hasStateProtection =
    Boolean(data.grounds.stateProtectionTried) &&
    data.grounds.stateProtectionDetails.trim().length >= 15;
  check(!hasStateProtection, {
    code: 'missing_state_protection',
    severity: 'critical',
    step: 2,
    titleKey: 'case.gap.stateProtection.title',
    hintKey: 'case.gap.stateProtection.hint'
  });
  check(data.grounds.internalFlightReason.trim().length < 15, {
    code: 'missing_internal_flight',
    severity: 'warning',
    step: 2,
    titleKey: 'case.gap.internalFlight.title',
    hintKey: 'case.gap.internalFlight.hint'
  });

  // Step 3: Chronology of incidents
  check(data.incidents.length === 0, {
    code: 'no_incidents',
    severity: 'critical',
    step: 3,
    titleKey: 'case.gap.noIncidents.title',
    hintKey: 'case.gap.noIncidents.hint'
  });

  if (data.incidents.length > 0) {
    check(
      data.incidents.some((inc) => !inc.date.trim()),
      {
        code: 'incident_missing_date',
        severity: 'critical',
        step: 3,
        titleKey: 'case.gap.missingDate.title',
        hintKey: 'case.gap.missingDate.hint'
      }
    );
    check(
      data.incidents.some((inc) => inc.facts.trim().length < 25 || !inc.place.trim()),
      {
        code: 'incident_thin_facts',
        severity: 'warning',
        step: 3,
        titleKey: 'case.gap.thinFacts.title',
        hintKey: 'case.gap.thinFacts.hint'
      }
    );
    check(
      data.incidents.every((inc) => !inc.policeResponse.trim()),
      {
        code: 'incident_no_police_note',
        severity: 'warning',
        step: 3,
        titleKey: 'case.gap.policeNote.title',
        hintKey: 'case.gap.policeNote.hint'
      }
    );

    const parsedDates = data.incidents
      .map((inc) => parsePartialDateMs(inc.date))
      .filter((ms): ms is number => ms !== null);
    let outOfOrder = false;
    for (let i = 1; i < parsedDates.length; i += 1) {
      if (parsedDates[i] < parsedDates[i - 1]) {
        outOfOrder = true;
        break;
      }
    }
    if (parsedDates.length >= 2) {
      check(outOfOrder, {
        code: 'incidents_unsorted',
        severity: 'warning',
        step: 3,
        titleKey: 'case.gap.unsorted.title',
        hintKey: 'case.gap.unsorted.hint'
      });
    }

    const entryMs = parsePartialDateMs(data.profile.spainEntryDate);
    if (entryMs !== null && parsedDates.length > 0) {
      const latestMs = Math.max(...parsedDates);
      const twelveMonthsMs = 365 * 24 * 60 * 60 * 1000;
      check(entryMs - latestMs > twelveMonthsMs, {
        code: 'entry_delay_gap',
        severity: 'warning',
        step: 3,
        titleKey: 'case.gap.delayGap.title',
        hintKey: 'case.gap.delayGap.hint'
      });
    }
  }

  // Step 4: Evidence checklist
  const hasAnyEvidence = Object.values(data.evidence).some((status) => status === 'have') || data.attachments.length > 0;
  check(!hasAnyEvidence, {
    code: 'no_evidence_marked',
    severity: 'warning',
    step: 4,
    titleKey: 'case.gap.noEvidence.title',
    hintKey: 'case.gap.noEvidence.hint'
  });

  const criticalCount = gaps.filter((g) => g.severity === 'critical').length;
  const warningCount = gaps.filter((g) => g.severity === 'warning').length;
  const passed = Math.max(0, totalChecks - gaps.length);
  const scorePct = totalChecks > 0 ? Math.round((passed / totalChecks) * 100) : 0;

  return { gaps, criticalCount, warningCount, scorePct };
}
