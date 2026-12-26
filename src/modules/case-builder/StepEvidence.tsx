import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconInfo } from '../../ui/Icons';
import { AttachmentsSection } from './AttachmentsSection';
import type { AttachmentErrorCode } from './media';
import {
  EVIDENCE_ITEM_IDS,
  EVIDENCE_STATUSES,
  type AttachmentMeta,
  type EvidenceItemId,
  type EvidenceMap,
  type EvidenceStatus,
  type Incident
} from './schema';

interface Props {
  lang: Lang;
  evidence: EvidenceMap;
  missingEvidenceReason: string;
  evidenceNotes: string;
  attachments: AttachmentMeta[];
  incidents: Incident[];
  previewUrls: Record<string, string>;
  onEvidenceChange: (next: EvidenceMap) => void;
  onMissingReasonChange: (value: string) => void;
  onNotesChange: (notes: string) => void;
  onAddAttachments: (files: File[]) => Promise<AttachmentErrorCode | null>;
  onUpdateAttachmentMeta: (id: string, patch: { caption?: string; episodeId?: string }) => void;
  onRemoveAttachment: (id: string) => Promise<void>;
  onOpenPdfAttachment: (id: string) => Promise<void>;
}

export function StepEvidence(props: Props) {
  const {
    lang,
    evidence,
    missingEvidenceReason,
    evidenceNotes,
    onEvidenceChange,
    onMissingReasonChange,
    onNotesChange
  } = props;

  const setItemStatus = (id: EvidenceItemId, status: EvidenceStatus) => {
    onEvidenceChange({ ...evidence, [id]: status });
  };

  return (
    <div className="case-step-stack">
      <div className="case-step-card">
        <h2 className="case-step-title">{t(lang, 'case.evidence.title')}</h2>
        <p className="case-step-hint">{t(lang, 'case.evidence.hint')}</p>

        <div className="evidence-list">
          {EVIDENCE_ITEM_IDS.map((id) => (
            <div key={id} className="evidence-row">
              <span className="evidence-label">{t(lang, `case.ev.${id}`)}</span>
              <div className="evidence-seg" role="group" aria-label={t(lang, `case.ev.${id}`)}>
                {EVIDENCE_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`ev-btn ev-${st} ${evidence[id] === st ? 'is-active' : ''}`.trim()}
                    aria-pressed={evidence[id] === st}
                    onClick={() => setItemStatus(id, st)}
                  >
                    {t(lang, `case.ev.${st}`)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="evidence-deleted-tip">
          <IconInfo size={15} />
          <span>{t(lang, 'case.evidence.deletedTip')}</span>
        </p>

        <div className="case-form-grid">
          <label className="evidence-notes-field">
            {t(lang, 'case.evidence.missingReasonLabel')}
            <textarea
              rows={3}
              value={missingEvidenceReason}
              onChange={(e) => onMissingReasonChange(e.target.value)}
              placeholder={t(lang, 'case.evidence.missingReasonPh')}
            />
          </label>

          <label className="evidence-notes-field">
            {t(lang, 'case.evidence.notesLabel')}
            <textarea
              rows={3}
              value={evidenceNotes}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder={t(lang, 'case.evidence.notesPh')}
            />
          </label>
        </div>
      </div>

      <AttachmentsSection
        lang={lang}
        attachments={props.attachments}
        incidents={props.incidents}
        previewUrls={props.previewUrls}
        onAddFiles={props.onAddAttachments}
        onUpdateMeta={props.onUpdateAttachmentMeta}
        onRemove={props.onRemoveAttachment}
        onOpenPdf={props.onOpenPdfAttachment}
      />
    </div>
  );
}
