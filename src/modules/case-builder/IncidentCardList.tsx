import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconTrash } from '../../ui/Icons';
import type { Incident } from './schema';

interface Props {
  lang: Lang;
  incidents: Incident[];
  onEdit: (incident: Incident) => void;
  onDelete: (id: string) => void;
}

export function IncidentCardList({ lang, incidents, onEdit, onDelete }: Props) {
  if (incidents.length === 0) {
    return <p className="empty-msg">{t(lang, 'case.incidents.empty')}</p>;
  }

  return (
    <div className="episodes-list">
      {incidents.map((inc, idx) => (
        <article key={inc.id} className="episode-card">
          <div className="episode-head">
            <div className="episode-meta">
              #{idx + 1} · {inc.date || '—'} · {inc.place || '—'}
            </div>
            <div className="episode-actions">
              <button type="button" className="episode-action-btn" onClick={() => onEdit(inc)}>
                {t(lang, 'case.incidents.editBtn')}
              </button>
              <button
                type="button"
                className="episode-action-btn is-danger"
                aria-label={t(lang, 'case.incidents.deleteBtn')}
                onClick={() => onDelete(inc.id)}
              >
                <IconTrash size={14} />
              </button>
            </div>
          </div>
          {inc.actor && (
            <p><strong>{t(lang, 'case.incidents.actor')}:</strong> {inc.actor}</p>
          )}
          <p><strong>{t(lang, 'case.incidents.facts')}:</strong> {inc.facts}</p>
          {inc.policeResponse && (
            <p><strong>{t(lang, 'case.incidents.police')}:</strong> {inc.policeResponse}</p>
          )}
          {inc.evidenceNote && (
            <p><strong>{t(lang, 'case.incidents.evidence')}:</strong> {inc.evidenceNote}</p>
          )}
        </article>
      ))}
    </div>
  );
}
