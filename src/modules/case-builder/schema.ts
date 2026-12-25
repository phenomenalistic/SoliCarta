import { z } from 'zod';

export const DOC_STATUS_IDS = ['none', 'cita', 'hoja_blanca', 'tarjeta_roja', 'other'] as const;
export type DocStatus = (typeof DOC_STATUS_IDS)[number];

export const GROUND_IDS = [
  'psg_lgtbi', 'political', 'nationality', 'religion', 'psg_gender', 'other_sub'
] as const;
export type GroundId = (typeof GROUND_IDS)[number];

export const PERSECUTOR_ACTOR_IDS = [
  'state_laws', 'police_security', 'family', 'groups_society'
] as const;
export type PersecutorActorId = (typeof PERSECUTOR_ACTOR_IDS)[number];

export const PERSECUTION_FORM_IDS = [
  'concealment', 'criminalization', 'phone_raids', 'conversion_family', 'threats_violence', 'deleted_proof'
] as const;
export type PersecutionFormId = (typeof PERSECUTION_FORM_IDS)[number];

export const STATE_PROTECTION_MODES = [
  'yes_refused', 'no_fear_police', 'police_are_persecutor'
] as const;
export type StateProtectionMode = (typeof STATE_PROTECTION_MODES)[number] | '';

export const EVIDENCE_ITEM_IDS = [
  'identity_docs', 'asylum_papers', 'entry_proof', 'police_reports', 'medical_reports',
  'digital_proof', 'partner_or_membership', 'guarantors_ngo', 'witnesses', 'ngo_or_media'
] as const;
export type EvidenceItemId = (typeof EVIDENCE_ITEM_IDS)[number];

export const EVIDENCE_STATUSES = ['have', 'can_get', 'missing'] as const;
export type EvidenceStatus = (typeof EVIDENCE_STATUSES)[number];

export const ATTACHMENT_MIME_TYPES = ['image/jpeg', 'application/pdf'] as const;
export type AttachmentMime = (typeof ATTACHMENT_MIME_TYPES)[number];

export const MAX_ATTACHMENTS = 20;
export const MAX_PDF_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 1280;
export const JPEG_QUALITY = 0.75;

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

export const IncidentSchema = z.object({
  id: z.string().min(1),
  date: z.string().default(''),
  datePrecision: z.enum(['exact', 'approx']).default('approx'),
  place: z.string().default(''),
  actor: z.string().default(''),
  facts: z.string().default(''),
  policeResponse: z.string().default(''),
  evidenceNote: z.string().default('')
});
export type Incident = z.infer<typeof IncidentSchema>;

export const CaseProfileSchema = z.object({
  fullNameOrAlias: z.string().default(''),
  nationality: z.string().default(''),
  dob: z.string().default(''),
  spainEntryDate: z.string().default(''),
  docStatus: z.enum(DOC_STATUS_IDS).default('none'),
  nieOrExp: z.string().default(''),
  cityInSpain: z.string().default(''),
  interviewDate: z.string().default(''),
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
  internalFlightReason: z.string().default('')
});
export type CaseGrounds = z.infer<typeof CaseGroundsSchema>;

const EvidenceMapSchema = z.object({
  identity_docs: z.enum(EVIDENCE_STATUSES).default('missing'),
  asylum_papers: z.enum(EVIDENCE_STATUSES).default('missing'),
  entry_proof: z.enum(EVIDENCE_STATUSES).default('missing'),
  police_reports: z.enum(EVIDENCE_STATUSES).default('missing'),
  medical_reports: z.enum(EVIDENCE_STATUSES).default('missing'),
  digital_proof: z.enum(EVIDENCE_STATUSES).default('missing'),
  partner_or_membership: z.enum(EVIDENCE_STATUSES).default('missing'),
  guarantors_ngo: z.enum(EVIDENCE_STATUSES).default('missing'),
  witnesses: z.enum(EVIDENCE_STATUSES).default('missing'),
  ngo_or_media: z.enum(EVIDENCE_STATUSES).default('missing')
});
export type EvidenceMap = z.infer<typeof EvidenceMapSchema>;

export const OarCaseDataSchema = z.object({
  version: z.literal(1).default(1),
  profile: CaseProfileSchema.default({}),
  grounds: CaseGroundsSchema.default({}),
  incidents: z.array(IncidentSchema).default([]),
  evidence: EvidenceMapSchema.default({}),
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
  format: z.literal('solicarta-vault'),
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
