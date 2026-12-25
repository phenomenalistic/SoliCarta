import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { safePct, type PublicStats } from './types';

interface Props {
  lang: Lang;
  funnel: PublicStats['funnel'];
  feedback: PublicStats['feedback'];
}

export function StatsFunnelCard({ lang, funnel, feedback }: Props) {
  const steps = [
    { key: 'opens', label: t(lang, 'stats.funnel.opens'), count: funnel.app_open, prev: funnel.app_open },
    { key: 'starts', label: t(lang, 'stats.funnel.starts'), count: funnel.scenario_start, prev: funnel.app_open },
    { key: 'cards', label: t(lang, 'stats.funnel.cards'), count: funnel.card_shown, prev: funnel.scenario_start },
    { key: 'replies', label: t(lang, 'stats.funnel.replies'), count: funnel.officer_reply, prev: funnel.card_shown },
    { key: 'feedback', label: t(lang, 'stats.funnel.feedback'), count: funnel.feedback, prev: funnel.card_shown }
  ];
  const maxVal = Math.max(1, ...steps.map((s) => s.count));

  const yesShare = safePct(feedback.yes, feedback.total);
  const partialShare = safePct(feedback.partial, feedback.total);
  const noShare = feedback.total > 0 ? Math.max(0, 100 - yesShare - partialShare) : 0;

  return (
    <>
      <section className="stats-card">
        <h2 className="stats-card-title">{t(lang, 'stats.funnel.title')}</h2>
        <div className="stats-funnel-list">
          {steps.map((step, idx) => {
            const widthPct = Math.max(step.count > 0 ? 4 : 0, Math.round((step.count / maxVal) * 100));
            const conv = idx === 0 ? null : step.prev > 0 ? safePct(step.count, step.prev) : null;
            return (
              <div key={step.key} className="stats-bar-row">
                <div className="stats-bar-head">
                  <span className="stats-bar-label">{step.label}</span>
                  <span className="stats-bar-nums">
                    <strong>{step.count.toLocaleString(lang)}</strong>
                    {conv !== null && (
                      <span className="stats-conv-pill" title={t(lang, 'stats.funnel.convLabel')}>
                        {conv}%
                      </span>
                    )}
                  </span>
                </div>
                <div className="stats-track" aria-hidden="true">
                  <div className="stats-fill stats-fill-navy" style={{ inlineSize: `${widthPct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="stats-card">
        <div className="stats-card-head-row">
          <h2 className="stats-card-title">{t(lang, 'stats.feedback.title')}</h2>
          <span className="stats-muted-meta">
            {feedback.total.toLocaleString(lang)} {t(lang, 'stats.feedback.votes')}
          </span>
        </div>

        {feedback.total === 0 ? (
          <p className="stats-empty-inline">{t(lang, 'stats.kpi.noFeedback')}</p>
        ) : (
          <>
            <div className="stats-stacked-track" aria-hidden="true">
              {yesShare > 0 && <div className="stats-seg-yes" style={{ inlineSize: `${yesShare}%` }} />}
              {partialShare > 0 && <div className="stats-seg-partial" style={{ inlineSize: `${partialShare}%` }} />}
              {noShare > 0 && <div className="stats-seg-no" style={{ inlineSize: `${noShare}%` }} />}
            </div>

            <div className="stats-feedback-legend">
              <div className="stats-legend-item">
                <span className="stats-dot stats-dot-yes" aria-hidden="true" />
                <span>{t(lang, 'stats.feedback.yes')}</span>
                <strong>{feedback.yes.toLocaleString(lang)} ({yesShare}%)</strong>
              </div>
              <div className="stats-legend-item">
                <span className="stats-dot stats-dot-partial" aria-hidden="true" />
                <span>{t(lang, 'stats.feedback.partial')}</span>
                <strong>{feedback.partial.toLocaleString(lang)} ({partialShare}%)</strong>
              </div>
              <div className="stats-legend-item">
                <span className="stats-dot stats-dot-no" aria-hidden="true" />
                <span>{t(lang, 'stats.feedback.no')}</span>
                <strong>{feedback.no.toLocaleString(lang)} ({noShare}%)</strong>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}
