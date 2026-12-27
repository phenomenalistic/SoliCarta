export const DOC_STATUS_IDS = ['none', 'cita', 'hoja_blanca', 'tarjeta_roja', 'other'] as const;
export type DocStatus = (typeof DOC_STATUS_IDS)[number];

export const INTERVIEWER_GENDER_PREFS = ['any', 'female', 'male'] as const;
export type InterviewerGenderPref = (typeof INTERVIEWER_GENDER_PREFS)[number];

export const EU_VISA_ANSWERS = ['unset', 'no', 'yes'] as const;
export type EuVisaAnswer = (typeof EU_VISA_ANSWERS)[number];

export const GROUND_IDS = [
  'psg_lgtbi',
  'political',
  'nationality',
  'religion',
  'race',
  'psg_gender',
  'other_sub'
] as const;
export type GroundId = (typeof GROUND_IDS)[number];

export const PERSECUTOR_ACTOR_IDS = [
  'state_laws',
  'police_security',
  'family',
  'groups_society'
] as const;
export type PersecutorActorId = (typeof PERSECUTOR_ACTOR_IDS)[number];

export const PERSECUTION_FORM_IDS = [
  'concealment',
  'criminalization',
  'phone_raids',
  'conversion_family',
  'threats_violence',
  'deleted_proof'
] as const;
export type PersecutionFormId = (typeof PERSECUTION_FORM_IDS)[number];

export const STATE_PROTECTION_MODES = [
  'yes_refused',
  'no_fear_police',
  'police_are_persecutor'
] as const;
export type StateProtectionMode = (typeof STATE_PROTECTION_MODES)[number] | '';

export const INCIDENT_SOURCE_TYPES = ['firsthand', 'secondhand'] as const;
export type IncidentSourceType = (typeof INCIDENT_SOURCE_TYPES)[number];

export const EVIDENCE_ITEM_IDS = [
  'identity_docs',
  'asylum_papers',
  'cita_attempts',
  'entry_proof',
  'police_reports',
  'medical_reports',
  'digital_proof',
  'partner_or_membership',
  'guarantors_ngo',
  'witnesses',
  'ngo_or_media'
] as const;
export type EvidenceItemId = (typeof EVIDENCE_ITEM_IDS)[number];

export const EVIDENCE_CHOICE_STATUSES = ['have', 'can_get', 'missing'] as const;
export type EvidenceChoiceStatus = (typeof EVIDENCE_CHOICE_STATUSES)[number];

export const EVIDENCE_STATUSES = ['unset', 'have', 'can_get', 'missing'] as const;
export type EvidenceStatus = (typeof EVIDENCE_STATUSES)[number];

export const ATTACHMENT_MIME_TYPES = ['image/jpeg', 'application/pdf'] as const;
export type AttachmentMime = (typeof ATTACHMENT_MIME_TYPES)[number];

export const MAX_ATTACHMENTS = 20;
export const MAX_PDF_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 1280;
export const JPEG_QUALITY = 0.75;
