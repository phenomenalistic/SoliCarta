import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconDownload, IconFileText, IconImage, IconTrash } from '../../ui/Icons';
import { formatFileSize } from './media';
import type { AttachmentMeta, Incident } from './schema';

interface Props {
  lang: Lang;
  att: AttachmentMeta;
  orderNumber: number;
  previewUrl?: string;
  sortedIncidents: Incident[];
  onUpdateMeta: (id: string, patch: { caption?: string; episodeId?: string }) => void;
  onRemove: (id: string) => Promise<void>;
  onOpenPdf: (id: string) => Promise<void>;
}

function shortSnippet(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 34 ? `${clean.slice(0, 33)}…` : clean;
}

export function AttachmentItemCard({
  lang,
  att,
  orderNumber,
  previewUrl,
  sortedIncidents,
  onUpdateMeta,
  onRemove,
  onOpenPdf
}: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isPdf = att.mime === 'application/pdf';
  const validEpId = sortedIncidents.some((i) => i.id === att.episodeId)
    ? (att.episodeId ?? '')
    : '';

  return (
    <article className="attachment-card">
      <div className="attachment-top-row">
        <div className="attachment-preview">
          {isPdf ? (
            <div className="attachment-pdf-thumb">
              <IconFileText size={20} />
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
              <IconImage size={20} />
            </div>
          )}
        </div>

        <div className="attachment-meta-block">
          <strong className="attachment-num-badge tabular-nums">
            {`#${String(orderNumber).padStart(2, '0')}`}
          </strong>
          <span className="attachment-meta-line tabular-nums">
            {att.createdAt.slice(0, 10)} · {formatFileSize(att.sizeBytes)}
            {isPdf && att.fileName ? ` · ${shortSnippet(att.fileName)}` : ''}
          </span>
        </div>

        {confirmDelete ? (
          <div className="inline-delete-confirm" role="group" aria-label={t(lang, 'case.common.deleteConfirm')}>
            <span className="inline-delete-label">{t(lang, 'case.common.deleteConfirm')}</span>
            <button
              type="button"
              className="inline-delete-yes"
              onClick={() => { setConfirmDelete(false); void onRemove(att.id); }}
            >
              {t(lang, 'case.common.yes')}
            </button>
            <button
              type="button"
              className="inline-delete-cancel"
              onClick={() => setConfirmDelete(false)}
            >
              {t(lang, 'case.vault.cancelBtn')}
            </button>
          </div>
        ) : (
          <div className="attachment-card-actions">
            <button
              type="button"
              className="square-icon-btn is-danger"
              aria-label={t(lang, 'case.attachments.deleteBtn')}
              title={t(lang, 'case.attachments.deleteBtn')}
              onClick={() => setConfirmDelete(true)}
            >
              <IconTrash size={15} />
            </button>
          </div>
        )}
      </div>

      {isPdf && (
        <button
          type="button"
          className="btn-secondary attachment-pdf-dl-btn"
          onClick={() => void onOpenPdf(att.id)}
        >
          <IconDownload size={15} />
          <span>{t(lang, 'case.attachments.openPdf')}</span>
        </button>
      )}

      <div className="attachment-fields">
        <label className="case-field">
          <span>{t(lang, 'case.attachments.captionLabel')}</span>
          <input
            value={att.caption}
            onChange={(e) => onUpdateMeta(att.id, { caption: e.target.value })}
            placeholder={t(lang, 'case.attachments.captionPh')}
          />
        </label>

        <label className="case-field">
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
}
