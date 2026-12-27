import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconPaperclip, IconShieldAlert } from '../../ui/Icons';
import { AttachmentItemCard } from './AttachmentItemCard';
import { EditorialSection } from './EditorialSection';
import { sortIncidentsChronologically } from './gapChecker';
import type { AttachmentErrorCode } from './media';
import { MAX_ATTACHMENTS, type AttachmentMeta, type Incident } from './schema';

interface Props {
  lang: Lang;
  attachments: AttachmentMeta[];
  incidents: Incident[];
  previewUrls: Record<string, string>;
  onAddFiles: (files: File[]) => Promise<AttachmentErrorCode | null>;
  onUpdateMeta: (id: string, patch: { caption?: string; episodeId?: string }) => void;
  onRemove: (id: string) => Promise<void>;
  onOpenPdf: (id: string) => Promise<void>;
}

const ERR_KEYS: Record<AttachmentErrorCode, string> = {
  limit: 'case.attachments.errLimit',
  unsupported: 'case.attachments.errUnsupported',
  pdf_too_large: 'case.attachments.errPdfTooLarge',
  decode_failed: 'case.attachments.errDecode'
};

export function AttachmentsSection({
  lang,
  attachments,
  incidents,
  previewUrls,
  onAddFiles,
  onUpdateMeta,
  onRemove,
  onOpenPdf
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [errorCode, setErrorCode] = useState<AttachmentErrorCode | null>(null);

  const sortedIncidents = useMemo(() => sortIncidentsChronologically(incidents), [incidents]);
  const atLimit = attachments.length >= MAX_ATTACHMENTS;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selected.length === 0) return;
    setErrorCode(null);
    setProcessing(true);
    try {
      const err = await onAddFiles(selected);
      if (err) setErrorCode(err);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <EditorialSection
      title={t(lang, 'case.evidence.secFiles')}
      badge={<span className="metric-stipple">{`${attachments.length} / ${MAX_ATTACHMENTS}`}</span>}
    >
      <p className="attachments-hint">{t(lang, 'case.attachments.hint')}</p>

      <div className="editorial-danger-box" role="note">
        <div className="editorial-danger-title">
          <IconShieldAlert size={18} />
          <span>{t(lang, 'case.attachments.stopWarningTitle')}</span>
        </div>
        <p>{t(lang, 'case.attachments.stopWarningBody')}</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf,.pdf"
        multiple
        className="sr-only-input"
        onChange={(e) => void handleFileChange(e)}
      />

      <button
        type="button"
        className="attachment-add-btn"
        disabled={processing || atLimit}
        onClick={() => inputRef.current?.click()}
      >
        <IconPaperclip size={17} />
        <span>
          {processing ? t(lang, 'case.attachments.processing') : t(lang, 'case.attachments.addBtn')}
        </span>
      </button>

      {errorCode && <p className="vault-error">{t(lang, ERR_KEYS[errorCode])}</p>}

      {attachments.length === 0 ? (
        <p className="empty-msg">{t(lang, 'case.attachments.empty')}</p>
      ) : (
        <div className="attachment-list">
          {attachments.map((att, idx) => (
            <AttachmentItemCard
              key={att.id}
              lang={lang}
              att={att}
              orderNumber={idx + 1}
              previewUrl={previewUrls[att.id]}
              sortedIncidents={sortedIncidents}
              onUpdateMeta={onUpdateMeta}
              onRemove={onRemove}
              onOpenPdf={onOpenPdf}
            />
          ))}
        </div>
      )}
    </EditorialSection>
  );
}
