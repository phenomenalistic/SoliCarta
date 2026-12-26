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
  const isPdf = att.mime === 'application/pdf';
  const validEpId = sortedIncidents.some((i) => i.id === att.episodeId)
    ? (att.episodeId ?? '')
    : '';

  return (
    <article className="attachment-card">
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
          <span className="attachment-meta-info">
            <strong className="attachment-num-badge">#{orderNumber}</strong>
            <span>
              {att.createdAt.slice(0, 10)} · {formatFileSize(att.sizeBytes)}
              {isPdf && att.fileName ? ` · ${shortSnippet(att.fileName)}` : ''}
            </span>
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
}
