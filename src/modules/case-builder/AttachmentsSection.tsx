import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconPaperclip, IconShieldAlert } from '../../ui/Icons';
import { AttachmentItemCard } from './AttachmentItemCard';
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
  const counterText = t(lang, 'case.attachments.counter')
    .replace('{count}', String(attachments.length))
    .replace('{max}', String(MAX_ATTACHMENTS));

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
    <div className="case-step-section attachments-section">
      <div className="attachments-head">
        <h2 className="case-step-title">{t(lang, 'case.attachments.title')}</h2>
        <span className="attachments-counter tabular-nums">{counterText}</span>
      </div>
      <p className="case-step-hint">{t(lang, 'case.attachments.hint')}</p>

      <div className="attachment-stop-warning" role="note">
        <IconShieldAlert size={20} className="stop-warning-icon" />
        <div>
          <strong>{t(lang, 'case.attachments.stopWarningTitle')}</strong>
          <p>{t(lang, 'case.attachments.stopWarningBody')}</p>
        </div>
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

      {errorCode && <p className="vault-error attachment-err">{t(lang, ERR_KEYS[errorCode])}</p>}

      {attachments.length === 0 ? (
        <p className="empty-msg attachment-empty">{t(lang, 'case.attachments.empty')}</p>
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
    </div>
  );
}
