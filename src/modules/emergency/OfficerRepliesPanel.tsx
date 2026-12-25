import { useState } from 'react';
import { OFFICER_REPLIES, t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { trackEvent } from '../../telemetry/beacon';

interface Props {
  lang: Lang;
  scenarioId: string;
}

export function OfficerRepliesPanel({ lang, scenarioId }: Props) {
  const [selectedReply, setSelectedReply] = useState<string | null>(null);

  const handleReply = (id: string, labelKey: string) => {
    setSelectedReply(labelKey);
    trackEvent({ event: 'officer_reply', module: 'emergency', scenario_id: scenarioId, lang, outcome: id });
  };

  return (
    <>
      {selectedReply && (
        <div className="reply-banner" role="status" aria-live="polite">
          <small>{t(lang, 'card.replySelected')}</small>
          <strong>{t(lang, selectedReply)}</strong>
        </div>
      )}

      <div className="replies-box">
        <p className="replies-title">{t(lang, 'card.repliesTitle')}</p>
        <div className="replies-grid">
          {OFFICER_REPLIES.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`reply-btn ${selectedReply === r.labelKey ? 'is-selected' : ''}`.trim()}
              lang="es"
              dir="ltr"
              onClick={() => handleReply(r.id, r.labelKey)}
            >
              {r.es}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export function CardFeedbackBox({ lang, scenarioId }: Props) {
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleFeedback = (outcome: 'yes' | 'partial' | 'no') => {
    setFeedbackSent(true);
    trackEvent({ event: 'feedback', module: 'emergency', scenario_id: scenarioId, lang, outcome });
  };

  return (
    <div className="feedback-box">
      {feedbackSent ? (
        <p className="feedback-thanks">{t(lang, 'card.feedbackThanks')}</p>
      ) : (
        <>
          <p className="feedback-title">{t(lang, 'card.feedbackTitle')}</p>
          <div className="feedback-row">
            <button type="button" className="fb-btn" onClick={() => handleFeedback('yes')}>
              {t(lang, 'card.feedbackYes')}
            </button>
            <button type="button" className="fb-btn" onClick={() => handleFeedback('partial')}>
              {t(lang, 'card.feedbackPart')}
            </button>
            <button type="button" className="fb-btn" onClick={() => handleFeedback('no')}>
              {t(lang, 'card.feedbackNo')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
