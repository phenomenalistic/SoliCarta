import type { CaseGap, GapSeverity, WizardStep } from './gapChecker';
import type { OarCaseData } from './schema';

export type GapCheckFn = (failed: boolean, gap: CaseGap) => void;
export type ParseDateFn = (input: string) => number | null;

const DAY_MS = 24 * 60 * 60 * 1000;
const SPAIN_NAMES = new Set([
  'spain', 'españa', 'espana', 'испания', 'іспанія', 'espagne', 'إسبانيا', 'اسبانيا'
]);
const NEGATIVE_VISA_ANSWERS = new Set([
  'no', 'none', 'нет', 'не было', 'небыло', 'ні', 'не було', 'non', 'aucun',
  'aucune', 'لا', 'لا يوجد', 'nada', 'ninguno', 'ninguna', '-', '—', 'n/a'
]);

function normalizeCountryAnswer(raw: string): string {
  return raw.trim().toLowerCase().replace(/[.,!?;:()[\]]/g, '').replace(/\s+/g, ' ');
}

function isSpainCountry(raw: string): boolean {
  return SPAIN_NAMES.has(normalizeCountryAnswer(raw));
}

function isNegativeAnswer(raw: string): boolean {
  return NEGATIVE_VISA_ANSWERS.has(normalizeCountryAnswer(raw));
}

function mk(
  code: string,
  severity: GapSeverity,
  step: WizardStep,
  keyBase: string,
  fieldId: string
): CaseGap {
  return {
    code,
    severity,
    step,
    fieldId,
    titleKey: `case.gap.${keyBase}.title`,
    hintKey: `case.gap.${keyBase}.hint`
  };
}

export function evaluateProfileGaps(
  data: OarCaseData,
  check: GapCheckFn,
  parseDate: ParseDateFn,
  nowMs: number
): void {
  const p = data.profile;
  check(!p.nationality.trim(), mk('missing_origin', 'critical', 1, 'origin', 'field-nationality'));
  check(!p.spainEntryDate.trim(), mk('missing_entry_date', 'warning', 1, 'entryDate', 'field-entry-date'));

  const entryMs = parseDate(p.spainEntryDate);
  const lateFiling =
    entryMs !== null &&
    nowMs - entryMs > 30 * DAY_MS &&
    (p.docStatus === 'none' || p.docStatus === 'cita') &&
    p.delayReason.trim().length < 10;
  check(lateFiling, mk('late_filing_unexplained', 'warning', 1, 'lateFiling', 'field-delay-reason'));

  const visa = p.schengenVisaCountry.trim();
  const hasDublinRisk =
    p.hasOtherEuVisa === 'yes' ||
    (p.hasOtherEuVisa === 'unset' && visa.length > 0 && !isSpainCountry(visa) && !isNegativeAnswer(visa));
  check(hasDublinRisk, mk('dublin_visa_notice', 'warning', 1, 'dublinVisa', 'field-eu-visa'));

  check(
    !p.notificationAddress.trim() && !p.cityInSpain.trim(),
    mk('missing_notification_address', 'warning', 1, 'notifAddress', 'field-notification-address')
  );
}

export function evaluateGroundsGaps(data: OarCaseData, check: GapCheckFn): void {
  const g = data.grounds;
  check(g.categories.length === 0, mk('missing_grounds', 'critical', 2, 'grounds', 'field-grounds-categories'));

  const hasStateProt = Boolean(g.stateProtectionTried) && g.stateProtectionDetails.trim().length >= 15;
  check(!hasStateProt, mk('missing_state_protection', 'critical', 2, 'stateProtection', 'field-state-protection'));
  check(g.returnFearDetails.trim().length < 15, mk('missing_return_fear', 'critical', 2, 'returnFear', 'field-return-fear'));
  check(g.internalFlightReason.trim().length < 15, mk('missing_internal_flight', 'warning', 2, 'internalFlight', 'field-internal-flight'));
}

export function evaluateIncidentGaps(
  data: OarCaseData,
  check: GapCheckFn,
  parseDate: ParseDateFn
): void {
  check(data.incidents.length === 0, mk('no_incidents', 'critical', 3, 'noIncidents', 'field-incident-form'));
  if (data.incidents.length === 0) return;

  check(
    data.incidents.some((inc) => !inc.date.trim()),
    mk('incident_missing_date', 'critical', 3, 'missingDate', 'field-incident-form')
  );
  check(
    data.incidents.some((inc) => inc.facts.trim().length < 25 || !inc.place.trim()),
    mk('incident_thin_facts', 'warning', 3, 'thinFacts', 'field-incident-form')
  );
  check(
    data.incidents.every((inc) => !inc.policeResponse.trim()),
    mk('incident_no_police_note', 'warning', 3, 'policeNote', 'field-incident-form')
  );

  const parsedDates = data.incidents
    .map((inc) => parseDate(inc.date))
    .filter((ms): ms is number => ms !== null);
  if (parsedDates.length >= 2) {
    let outOfOrder = false;
    for (let i = 1; i < parsedDates.length; i += 1) {
      if (parsedDates[i] < parsedDates[i - 1]) {
        outOfOrder = true;
        break;
      }
    }
    check(outOfOrder, mk('incidents_unsorted', 'warning', 3, 'unsorted', 'field-incident-list'));
  }

  const entryMs = parseDate(data.profile.spainEntryDate);
  if (entryMs !== null && parsedDates.length > 0) {
    const latestMs = Math.max(...parsedDates);
    check(entryMs - latestMs > 365 * DAY_MS, mk('entry_delay_gap', 'warning', 3, 'delayGap', 'field-incident-form'));
  }
}

export function evaluateEvidenceGaps(data: OarCaseData, check: GapCheckFn): void {
  const statuses = Object.values(data.evidence);
  const hasAnyEvidence = statuses.some((st) => st === 'have') || data.attachments.length > 0;
  const hasAnyMarked =
    statuses.some((st) => st === 'have' || st === 'can_get') || data.attachments.length > 0;
  check(!hasAnyEvidence, mk('no_evidence_marked', 'warning', 4, 'noEvidence', 'field-evidence-list'));

  const missingCount = statuses.filter((st) => st === 'missing').length;
  const needsMissingReason =
    (missingCount >= 2 || !hasAnyMarked) && data.missingEvidenceReason.trim().length < 15;
  check(needsMissingReason, mk('missing_evidence_unexplained', 'warning', 4, 'missingEvidence', 'field-missing-evidence'));
}
