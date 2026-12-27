import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { AttachmentsSection } from './AttachmentsSection';
import { EditorialSection } from './EditorialSection';
import type { AttachmentErrorCode } from './media';
import {
  EVIDENCE_CHOICE_STATUSES,
  EVIDENCE_ITEM_IDS,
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

  const markedCount = EVIDENCE_ITEM_IDS.filter((id) => evidence[id] !== 'unset').length;

  const toggleItemStatus = (id: EvidenceItemId, status: EvidenceStatus) => {
    const nextStatus: EvidenceStatus = evidence[id] === status ? 'unset' : status;
    onEvidenceChange({ ...evidence, [id]: nextStatus });
  };

  return (
    <div>
      <header className="ed-step-header">
        <h1 className="ed-step-title">{t(lang, 'case.evidence.title')}</h1>
        <p className="ed-step-sub">{t(lang, 'case.evidence.hint')}</p>
      </header>

      <EditorialSection
        title={t(lang, 'case.evidence.secChecklist')}
        badge={<span className="metric-stipple">{`${markedCount} / ${EVIDENCE_ITEM_IDS.length}`}</span>}
        first
      >
        <div id="field-evidence-list" className="evidence-list">
          {EVIDENCE_ITEM_IDS.map((id) => (
            <div key={id} className="evidence-row">
              <span className="evidence-label">{t(lang, `case.ev.${id}`)}</span>
              <div className="seg-matrix cols-3" role="group" aria-label={t(lang, `case.ev.${id}`)}>
                {EVIDENCE_CHOICE_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`seg-cell ${evidence[id] === st ? 'is-active' : ''}`.trim()}
                    aria-pressed={evidence[id] === st}
                    onClick={() => toggleItemStatus(id, st)}
                  >
                    {t(lang, `case.ev.${st}`)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="editorial-note">{t(lang, 'case.evidence.deletedTip')}</div>

        <label className="case-field">
          <span>{t(lang, 'case.evidence.missingReasonLabel')}</span>
          <textarea
            rows={3}
            id="field-missing-evidence"
            value={missingEvidenceReason}
            onChange={(e) => onMissingReasonChange(e.target.value)}
            placeholder={t(lang, 'case.evidence.missingReasonPh')}
          />
        </label>

        <label className="case-field">
          <span>{t(lang, 'case.evidence.notesLabel')}</span>
          <textarea
            rows={3}
            value={evidenceNotes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder={t(lang, 'case.evidence.notesPh')}
          />
        </label>
      </EditorialSection>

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
