import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconEdit, IconTrash } from '../../ui/Icons';
import type { Incident } from './schema';

interface Props {
  lang: Lang;
  incidents: Incident[];
  onEdit: (incident: Incident) => void;
  onDelete: (id: string) => void;
}

export function IncidentCardList({ lang, incidents, onEdit, onDelete }: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (incidents.length === 0) {
    return <p className="empty-msg">{t(lang, 'case.incidents.empty')}</p>;
  }

  return (
    <div className="timeline-blocks">
      {incidents.map((inc, idx) => {
        const isSecondhand = inc.sourceType === 'secondhand';
        const isExact = inc.datePrecision === 'exact';
        const confirming = confirmId === inc.id;
        return (
          <article key={inc.id} className="timeline-block">
            <div className="timeline-date-col">
              <span className="timeline-order-tag">{`#${String(idx + 1).padStart(2, '0')}`}</span>
              <span className="timeline-date-num">{inc.date || '—'}</span>
              <span className="timeline-order-tag">
                {t(lang, isExact ? 'case.incidents.precisionExact' : 'case.incidents.precisionApprox')}
              </span>
              <span className={`episode-source-tag ${isSecondhand ? 'is-secondhand' : ''}`.trim()}>
                {t(lang, isSecondhand ? 'case.incidents.sourceSecondhand' : 'case.incidents.sourceFirsthand')}
              </span>
            </div>

            <div className="timeline-facts-col">
              <div className="episode-head">
                <span className="episode-place">{inc.place || '—'}</span>
                {confirming ? (
                  <div className="inline-delete-confirm" role="group" aria-label={t(lang, 'case.common.deleteConfirm')}>
                    <span className="inline-delete-label">{t(lang, 'case.common.deleteConfirm')}</span>
                    <button
                      type="button"
                      className="inline-delete-yes"
                      onClick={() => { setConfirmId(null); onDelete(inc.id); }}
                    >
                      {t(lang, 'case.common.yes')}
                    </button>
                    <button
                      type="button"
                      className="inline-delete-cancel"
                      onClick={() => setConfirmId(null)}
                    >
                      {t(lang, 'case.vault.cancelBtn')}
                    </button>
                  </div>
                ) : (
                  <div className="episode-actions">
                    <button
                      type="button"
                      className="square-icon-btn"
                      aria-label={t(lang, 'case.incidents.editBtn')}
                      title={t(lang, 'case.incidents.editBtn')}
                      onClick={() => onEdit(inc)}
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      type="button"
                      className="square-icon-btn is-danger"
                      aria-label={t(lang, 'case.incidents.deleteBtn')}
                      title={t(lang, 'case.incidents.deleteBtn')}
                      onClick={() => setConfirmId(inc.id)}
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                )}
              </div>

              {inc.actor && (
                <p><strong>{t(lang, 'case.incidents.actor')}:</strong> {inc.actor}</p>
              )}
              <p><strong>{t(lang, 'case.incidents.facts')}:</strong> {inc.facts}</p>
              {inc.witnesses && (
                <p><strong>{t(lang, 'case.incidents.witnesses')}:</strong> {inc.witnesses}</p>
              )}
              {inc.policeResponse && (
                <p><strong>{t(lang, 'case.incidents.police')}:</strong> {inc.policeResponse}</p>
              )}
              {inc.evidenceNote && (
                <p><strong>{t(lang, 'case.incidents.evidence')}:</strong> {inc.evidenceNote}</p>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
