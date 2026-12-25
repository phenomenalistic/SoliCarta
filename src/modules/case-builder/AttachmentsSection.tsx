import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconDownload, IconFileText, IconImage, IconPaperclip, IconTrash } from '../../ui/Icons';
import { sortIncidentsChronologically } from './gapChecker';
import { formatFileSize, type AttachmentErrorCode } from './media';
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

function shortSnippet(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 34 ? `${clean.slice(0, 33)}…` : clean;
}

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
    <div className="case-step-card">
      <div className="attachments-head">
        <h2 className="case-step-title">{t(lang, 'case.attachments.title')}</h2>
        <span className="attachments-counter">{counterText}</span>
      </div>
      <p className="case-step-hint">{t(lang, 'case.attachments.hint')}</p>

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
        className="btn-secondary btn-full attachment-add-btn"
        disabled={processing || atLimit}
        onClick={() => inputRef.current?.click()}
      >
        <IconPaperclip size={16} />
        <span>
          {processing ? t(lang, 'case.attachments.processing') : t(lang, 'case.attachments.addBtn')}
        </span>
      </button>

      {errorCode && <p className="vault-error attachment-err">{t(lang, ERR_KEYS[errorCode])}</p>}

      {attachments.length === 0 ? (
        <p className="empty-msg attachment-empty">{t(lang, 'case.attachments.empty')}</p>
      ) : (
        <div className="attachment-list">
          {attachments.map((att) => {
            const isPdf = att.mime === 'application/pdf';
            const previewUrl = previewUrls[att.id];
            const validEpId = sortedIncidents.some((i) => i.id === att.episodeId)
              ? (att.episodeId ?? '')
              : '';
            return (
              <article key={att.id} className="attachment-card">
                <div className="attachment-preview">
                  {isPdf ? (
                    <div className="attachment-pdf-thumb">
                      <IconFileText size={24} />
                      <span>PDF</span>
                    </div>
                  ) : previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={att.caption || t(lang, 'case.attachments.untitled')}
                      className="attachment-img-thumb"
                    />
                  ) : (
                    <div className="attachment-pdf-thumb">
                      <IconImage size={24} />
                    </div>
                  )}
                </div>

                <div className="attachment-body">
                  <div className="attachment-meta-row">
                    <span>
                      {att.createdAt.slice(0, 10)} · {formatFileSize(att.sizeBytes)}
                      {isPdf && att.fileName ? ` · ${shortSnippet(att.fileName)}` : ''}
                    </span>
                    <div className="attachment-card-actions">
                      {isPdf && (
                        <button
                          type="button"
                          className="episode-action-btn"
                          onClick={() => void onOpenPdf(att.id)}
                        >
                          <IconDownload size={13} />
                          <span>{t(lang, 'case.attachments.openPdf')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="episode-action-btn is-danger"
                        aria-label={t(lang, 'case.attachments.deleteBtn')}
                        onClick={() => void onRemove(att.id)}
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  </div>

                  <label className="attachment-field">
                    <span>{t(lang, 'case.attachments.captionLabel')}</span>
                    <input
                      value={att.caption}
                      onChange={(e) => onUpdateMeta(att.id, { caption: e.target.value })}
                      placeholder={t(lang, 'case.attachments.captionPh')}
                    />
                  </label>

                  <label className="attachment-field">
                    <span>{t(lang, 'case.attachments.episodeLabel')}</span>
                    <select
                      value={validEpId}
                      onChange={(e) =>
                        onUpdateMeta(att.id, { episodeId: e.target.value || undefined })
                      }
                    >
                      <option value="">{t(lang, 'case.attachments.episodeNone')}</option>
                      {sortedIncidents.map((inc, idx) => (
                        <option key={inc.id} value={inc.id}>
                          #{idx + 1} · {inc.date || '—'} · {shortSnippet(inc.place || inc.facts)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
