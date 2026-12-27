import type { Lang } from '../../engine/schema';
import type { GapAnalysis, WizardStep } from './gapChecker';
import type { AttachmentErrorCode } from './media';
import type { EncryptedEnvelope, Incident, IncidentDraft, OarCaseData } from './schema';
import { StepEvidence } from './StepEvidence';
import { StepGrounds } from './StepGrounds';
import { StepIncidents } from './StepIncidents';
import { StepProfile } from './StepProfile';
import { StepReviewExport } from './StepReviewExport';
import type { PersistStatus } from './storage';
import type { RestoreResult } from './useVaultController';

interface Props {
  lang: Lang;
  step: WizardStep;
  data: OarCaseData;
  analysis: GapAnalysis;
  busy: boolean;
  persistStatus: PersistStatus;
  previewUrls: Record<string, string>;
  includeGapsInExport: boolean;
  onToggleIncludeGaps: (next: boolean) => void;
  onUpdateData: (next: OarCaseData) => void;
  onJumpToStep: (step: WizardStep, fieldId?: string) => void;
  onAddAttachments: (files: File[]) => Promise<AttachmentErrorCode | null>;
  onUpdateAttachmentMeta: (id: string, patch: { caption?: string; episodeId?: string }) => void;
  onRemoveAttachment: (id: string) => Promise<void>;
  onOpenPdfAttachment: (id: string) => Promise<void>;
  onPrintPdf: () => void;
  onDownloadHtmlDossier: () => Promise<void>;
  onDownloadBackup: () => Promise<void>;
  onRestoreBackup: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
  onWipeVault: () => Promise<void>;
}

export function CaseStepContent(props: Props) {
  const { lang, step, data, analysis, onUpdateData, onJumpToStep } = props;

  const handleIncidentsChange = (incidents: Incident[], nextDraft?: IncidentDraft) => {
    const validIds = new Set(incidents.map((i) => i.id));
    const attachments = data.attachments.map((att) =>
      att.episodeId && !validIds.has(att.episodeId) ? { ...att, episodeId: undefined } : att
    );
    onUpdateData({ ...data, incidents, attachments, incidentDraft: nextDraft });
  };

  if (step === 1) {
    return <StepProfile lang={lang} profile={data.profile} onChange={(profile) => onUpdateData({ ...data, profile })} />;
  }
  if (step === 2) {
    return <StepGrounds lang={lang} grounds={data.grounds} onChange={(grounds) => onUpdateData({ ...data, grounds })} />;
  }
  if (step === 3) {
    return (
      <StepIncidents
        lang={lang}
        incidents={data.incidents}
        savedDraft={data.incidentDraft}
        onChange={handleIncidentsChange}
        onDraftChange={(incidentDraft) => onUpdateData({ ...data, incidentDraft })}
        onGoToEvidence={() => onJumpToStep(4)}
      />
    );
  }
  if (step === 4) {
    return (
      <StepEvidence
        lang={lang}
        evidence={data.evidence}
        missingEvidenceReason={data.missingEvidenceReason}
        evidenceNotes={data.evidenceNotes}
        attachments={data.attachments}
        incidents={data.incidents}
        previewUrls={props.previewUrls}
        onEvidenceChange={(evidence) => onUpdateData({ ...data, evidence })}
        onMissingReasonChange={(missingEvidenceReason) => onUpdateData({ ...data, missingEvidenceReason })}
        onNotesChange={(evidenceNotes) => onUpdateData({ ...data, evidenceNotes })}
        onAddAttachments={props.onAddAttachments}
        onUpdateAttachmentMeta={props.onUpdateAttachmentMeta}
        onRemoveAttachment={props.onRemoveAttachment}
        onOpenPdfAttachment={props.onOpenPdfAttachment}
      />
    );
  }
  return (
    <StepReviewExport
      lang={lang}
      busy={props.busy}
      persistStatus={props.persistStatus}
      analysis={analysis}
      docStatus={data.profile.docStatus}
      oarCaseNumber={data.profile.oarCaseNumber}
      incidentsCount={data.incidents.length}
      attachmentsCount={data.attachments.length}
      includeGapsInExport={props.includeGapsInExport}
      onToggleIncludeGaps={props.onToggleIncludeGaps}
      onJumpToStep={onJumpToStep}
      onPrintPdf={props.onPrintPdf}
      onDownloadHtmlDossier={props.onDownloadHtmlDossier}
      onDownloadBackup={props.onDownloadBackup}
      onRestoreBackup={props.onRestoreBackup}
      onWipeVault={props.onWipeVault}
    />
  );
}
