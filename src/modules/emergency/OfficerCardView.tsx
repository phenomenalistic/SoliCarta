import { useState } from 'react';
import { OFFICER_REPLIES, t, tEs } from '../../engine/content';
import type { EmergencyCard, Lang } from '../../engine/schema';
import { trackEvent } from '../../telemetry/beacon';

interface Props {
  lang: Lang;
  scenarioId: string;
  card: EmergencyCard;
  onBack: () => void;
}

export function OfficerCardView({ lang, scenarioId, card, onBack }: Props) {
  const [selectedReply, setSelectedReply] = useState<string | null>(null);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleReply = (id: string, labelKey: string) => {
    setSelectedReply(labelKey);
    trackEvent({ event: 'officer_reply', module: 'emergency', scenario_id: scenarioId, lang, outcome: id });
  };

  const handleFeedback = (outcome: 'yes' | 'partial' | 'no') => {
    setFeedbackSent(true);
    trackEvent({ event: 'feedback', module: 'emergency', scenario_id: scenarioId, lang, outcome });
  };

  return (
    <section className="card-view">
      <div className="top-actions">
        <button className="btn-secondary" onClick={onBack}>← {t(lang, 'nav.back')}</button>
        <a className="btn-call-small" href="tel:112">112</a>
      </div>

      <p className="show-prompt">{t(lang, 'card.showPrompt')}</p>

      <article className={`official-card severity-${card.severity}`} lang="es">
        <div className="officer-note">{tEs('card.officerNote')}</div>
        <h2 className="official-title">{tEs(card.titleKey)}</h2>
        <p className="official-summary">{tEs(card.summaryKey)}</p>

        <div className="official-block flag">
          <span className="block-label">{tEs('card.label.redFlag')}</span>
          <p>{tEs(card.redFlagKey)}</p>
        </div>

        <div className="official-block request">
          <span className="block-label">{tEs('card.label.request')}</span>
          <p>{tEs(card.requestKey)}</p>
        </div>

        <div className="official-block rights">
          <span className="block-label">{tEs('card.label.rights')}</span>
          <p>{tEs(card.rightsKey)}</p>
        </div>

        {lang !== 'es' && (
          <details className="user-preview">
            <summary>{t(lang, card.titleKey)}</summary>
            <p>{t(lang, card.requestKey)}</p>
          </details>
        )}
      </article>

      {selectedReply && (
        <div className="reply-banner" role="status">
          <small>{t(lang, 'card.replySelected')}</small>
          <strong>{t(lang, selectedReply)}</strong>
        </div>
      )}

      <div className="replies-box">
        <p className="replies-title">{t(lang, 'card.repliesTitle')}</p>
        <div className="replies-grid">
          {OFFICER_REPLIES.map((r) => (
            <button key={r.id} className="reply-btn" lang="es" onClick={() => handleReply(r.id, r.labelKey)}>
              {r.es}
            </button>
          ))}
        </div>
      </div>

      <div className="feedback-box">
        {feedbackSent ? (
          <p className="feedback-thanks">{t(lang, 'card.feedbackThanks')}</p>
        ) : (
          <>
            <p>{t(lang, 'card.feedbackTitle')}</p>
            <div className="feedback-row">
              <button className="fb-btn" onClick={() => handleFeedback('yes')}>{t(lang, 'card.feedbackYes')}</button>
              <button className="fb-btn" onClick={() => handleFeedback('partial')}>{t(lang, 'card.feedbackPart')}</button>
              <button className="fb-btn" onClick={() => handleFeedback('no')}>{t(lang, 'card.feedbackNo')}</button>
            </div>
          </>
        )}
      </div>

      <p className="disclaimer">{t(lang, 'card.disclaimer')}</p>
    </section>
  );
}
