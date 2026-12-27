import type { Lang } from '../../engine/schema';
import { bi } from './CasePrintSections';
import { buildEpisodeIndex } from './htmlExportParts';
import { formatFileSize } from './media';
import type { AttachmentMeta, Incident } from './schema';

interface Props {
  lang: Lang;
  attachments: AttachmentMeta[];
  sortedIncidents: Incident[];
  previewUrls: Record<string, string>;
}

export function CasePrintAnnex({ lang, attachments, sortedIncidents, previewUrls }: Props) {
  if (attachments.length === 0) return null;

  const epIndex = buildEpisodeIndex(sortedIncidents);
  const numbered = attachments.map((att, idx) => ({ att, num: idx + 1 }));
  const photos = numbered.filter(({ att }) => att.mime === 'image/jpeg');
  const pdfs = numbered.filter(({ att }) => att.mime === 'application/pdf');

  const formatEp = (episodeId?: string): string => {
    if (!episodeId) return '';
    const ep = epIndex.get(episodeId);
    if (!ep) return '';
    return `${bi(lang, 'case.attachments.episodeRef')} #${ep.num}${ep.date ? ` (${ep.date})` : ''}`;
  };

  return (
    <section className="print-section print-annex-section">
      <h2>{bi(lang, 'case.print.sec6')}</h2>

      {photos.length > 0 && (
        <div className="print-annex-block">
          <h3 className="print-subhead">{bi(lang, 'case.print.photosSub')}</h3>
          <div className="print-photo-list">
            {photos.map(({ att, num }) => {
              const url = previewUrls[att.id];
              const epText = formatEp(att.episodeId);
              const caption = att.caption.trim() || bi(lang, 'case.attachments.untitled');
              return (
                <figure key={att.id} className="print-photo-card">
                  {url && <img src={url} alt={caption} className="print-photo-img" />}
                  <figcaption className="print-photo-caption">
                    <strong>
                      {bi(lang, 'case.print.annexItem')} #{num}: {caption}
                    </strong>
                    <div className="print-photo-meta">
                      {att.createdAt.slice(0, 10)} · {formatFileSize(att.sizeBytes)}
                      {epText ? ` · ${epText}` : ''}
                    </div>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      )}

      {pdfs.length === 0 && (
        <div className="print-block">
          <strong>{bi(lang, 'case.print.filesSummary')}:</strong>{' '}
          <span className="print-summary-badge">{attachments.length}</span>
        </div>
      )}

      {pdfs.length > 0 && (
        <div className="print-annex-block">
          <h3 className="print-subhead">{bi(lang, 'case.print.pdfsSub')}</h3>
          <table className="print-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{bi(lang, 'case.print.docCol')}</th>
                <th>{bi(lang, 'case.print.episodeCol')}</th>
                <th>{bi(lang, 'case.print.dateCol')}</th>
                <th>{bi(lang, 'case.print.sizeCol')}</th>
              </tr>
            </thead>
            <tbody>
              {pdfs.map(({ att, num }) => (
                <tr key={att.id}>
                  <td>{bi(lang, 'case.print.annexItem')} #{num} (PDF)</td>
                  <td>
                    <strong>{att.caption.trim() || att.fileName || bi(lang, 'case.attachments.untitled')}</strong>
                    <div className="print-photo-meta">{bi(lang, 'case.print.pdfAttachedNote')}</div>
                  </td>
                  <td>{formatEp(att.episodeId) || '—'}</td>
                  <td>{att.createdAt.slice(0, 10)}</td>
                  <td>{formatFileSize(att.sizeBytes)}</td>
                </tr>
              ))}
              <tr className="print-summary-row">
                <td colSpan={4}>{bi(lang, 'case.print.filesSummary')}</td>
                <td>
                  <span className="print-summary-badge">{attachments.length}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
