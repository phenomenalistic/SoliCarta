import { z } from 'zod';
import {
  ATTACHMENT_MIME_TYPES,
  DOC_STATUS_IDS,
  EU_VISA_ANSWERS,
  EVIDENCE_STATUSES,
  GROUND_IDS,
  INCIDENT_SOURCE_TYPES,
  INTERVIEWER_GENDER_PREFS,
  PERSECUTION_FORM_IDS,
  PERSECUTOR_ACTOR_IDS,
  STATE_PROTECTION_MODES
} from './schemaConstants';

export * from './schemaConstants';

export const AttachmentMetaSchema = z.object({
  id: z.string().min(1),
  caption: z.string().default(''),
  mime: z.enum(ATTACHMENT_MIME_TYPES),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.string().min(10),
  episodeId: z.string().optional(),
  fileName: z.string().optional()
});
export type AttachmentMeta = z.infer<typeof AttachmentMetaSchema>;

export const IncidentDraftSchema = z.object({
  date: z.string().default(''),
  datePrecision: z.enum(['exact', 'approx']).default('approx'),
  place: z.string().default(''),
  actor: z.string().default(''),
  facts: z.string().default(''),
  policeResponse: z.string().default(''),
  evidenceNote: z.string().default(''),
  sourceType: z.enum(INCIDENT_SOURCE_TYPES).default('firsthand'),
  witnesses: z.string().default('')
});
export type IncidentDraft = z.infer<typeof IncidentDraftSchema>;

export const IncidentSchema = IncidentDraftSchema.extend({
  id: z.string().min(1)
});
export type Incident = z.infer<typeof IncidentSchema>;

export const CaseProfileSchema = z.object({
  fullNameOrAlias: z.string().default(''),
  chosenNameOrPronouns: z.string().default(''),
  nationality: z.string().default(''),
  dob: z.string().default(''),
  spainEntryDate: z.string().default(''),
  docStatus: z.enum(DOC_STATUS_IDS).default('none'),
  nieOrExp: z.string().default(''),
  oarCaseNumber: z.string().default(''),
  cityInSpain: z.string().default(''),
  notificationAddress: z.string().default(''),
  familySummary: z.string().default(''),
  travelRoute: z.string().default(''),
  hasOtherEuVisa: z.enum(EU_VISA_ANSWERS).default('unset'),
  schengenVisaCountry: z.string().default(''),
  delayReason: z.string().default(''),
  interviewDate: z.string().default(''),
  interviewLang: z.string().default(''),
  interviewerGenderPref: z.enum(INTERVIEWER_GENDER_PREFS).default('any'),
  vulnerabilityOrHealth: z.string().default('')
});
export type CaseProfile = z.infer<typeof CaseProfileSchema>;

export const CaseGroundsSchema = z.object({
  categories: z.array(z.enum(GROUND_IDS)).default([]),
  persecutorType: z.enum(['', 'state', 'non_state', 'both']).default(''),
  persecutorActors: z.array(z.enum(PERSECUTOR_ACTOR_IDS)).default([]),
  persecutionForms: z.array(z.enum(PERSECUTION_FORM_IDS)).default([]),
  stateProtectionTried: z.enum(['', ...STATE_PROTECTION_MODES]).default(''),
  stateProtectionDetails: z.string().default(''),
  internalFlightReason: z.string().default(''),
  surPlaceDetails: z.string().default(''),
  returnFearDetails: z.string().default(''),
  sogiescTrajectory: z.string().default(''),
  delayedDisclosureReason: z.string().default('')
});
export type CaseGrounds = z.infer<typeof CaseGroundsSchema>;

const EvidenceMapSchema = z.object({
  identity_docs: z.enum(EVIDENCE_STATUSES).default('unset'),
  asylum_papers: z.enum(EVIDENCE_STATUSES).default('unset'),
  cita_attempts: z.enum(EVIDENCE_STATUSES).default('unset'),
  entry_proof: z.enum(EVIDENCE_STATUSES).default('unset'),
  police_reports: z.enum(EVIDENCE_STATUSES).default('unset'),
  medical_reports: z.enum(EVIDENCE_STATUSES).default('unset'),
  digital_proof: z.enum(EVIDENCE_STATUSES).default('unset'),
  partner_or_membership: z.enum(EVIDENCE_STATUSES).default('unset'),
  guarantors_ngo: z.enum(EVIDENCE_STATUSES).default('unset'),
  witnesses: z.enum(EVIDENCE_STATUSES).default('unset'),
  ngo_or_media: z.enum(EVIDENCE_STATUSES).default('unset')
});
export type EvidenceMap = z.infer<typeof EvidenceMapSchema>;

export const OarCaseDataSchema = z.object({
  version: z.literal(1).default(1),
  profile: CaseProfileSchema.default({}),
  grounds: CaseGroundsSchema.default({}),
  incidents: z.array(IncidentSchema).default([]),
  incidentDraft: IncidentDraftSchema.optional(),
  evidence: EvidenceMapSchema.default({}),
  missingEvidenceReason: z.string().default(''),
  evidenceNotes: z.string().default(''),
  attachments: z.array(AttachmentMetaSchema).default([])
});
export type OarCaseData = z.infer<typeof OarCaseDataSchema>;

export const BackupPayloadV2Schema = z.object({
  version: z.literal(2),
  caseData: OarCaseDataSchema,
  attachments: z.record(z.string(), z.string()).default({})
});
export type BackupPayloadV2 = z.infer<typeof BackupPayloadV2Schema>;

export const EncryptedEnvelopeSchema = z.object({
  format: z.enum(['foliario-vault', 'solicarta-vault']),
  v: z.union([z.literal(1), z.literal(2)]),
  kdf: z.literal('PBKDF2-SHA256'),
  iter: z.number().int().min(10000).max(2000000),
  salt: z.string().min(16),
  iv: z.string().min(12),
  ct: z.string().min(16),
  updatedAt: z.string().min(10)
});
export type EncryptedEnvelope = z.infer<typeof EncryptedEnvelopeSchema>;

export function createEmptyCase(): OarCaseData {
  return OarCaseDataSchema.parse({});
}

export function createEmptyIncidentDraft(): IncidentDraft {
  return IncidentDraftSchema.parse({});
}

const LEGACY_STORAGE_KEY = 'solicarta_case_episodes_v1';

export function readLegacyEpisodes(): Incident[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.facts === 'string' && item.facts.trim().length > 0)
      .map((item, idx) =>
        IncidentSchema.parse({
          id: typeof item.id === 'string' && item.id ? item.id : `legacy-${idx}`,
          date: typeof item.date === 'string' ? item.date : '',
          datePrecision: 'approx',
          place: typeof item.place === 'string' ? item.place : '',
          actor: typeof item.actor === 'string' ? item.actor : '',
          facts: item.facts.trim(),
          policeResponse: '',
          evidenceNote: typeof item.evidence === 'string' ? item.evidence : ''
        })
      );
  } catch {
    return [];
  }
}

export function clearLegacyEpisodes(): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
