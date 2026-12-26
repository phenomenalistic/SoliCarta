import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { trackEvent } from '../../telemetry/beacon';
import { IconCheck } from '../../ui/Icons';

interface Props {
  lang: Lang;
}

const SESSION_KEY = 'solicarta_case_feedback_sent_v1';
type FeedbackChoice = 'yes' | 'partial' | 'no';

function readSentFlag(): boolean {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function CaseFeedbackCard({ lang }: Props) {
  const [sent, setSent] = useState<boolean>(readSentFlag);

  const handleVote = (outcome: FeedbackChoice) => {
    if (sent) return;
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore sessionStorage restrictions
    }
    setSent(true);
    trackEvent({ event: 'feedback', module: 'case', outcome, lang });
  };

  return (
    <div className="case-step-card feedback-card">
      <h3 className="feedback-title">{t(lang, 'case.feedback.title')}</h3>
      {sent ? (
        <p className="feedback-thanks" role="status">
          <IconCheck size={16} />
          <span>{t(lang, 'case.feedback.thanks')}</span>
        </p>
      ) : (
        <>
          <p className="case-step-hint feedback-hint">{t(lang, 'case.feedback.hint')}</p>
          <div className="feedback-btn-row" role="group" aria-label={t(lang, 'case.feedback.title')}>
            <button type="button" className="btn-secondary feedback-btn" onClick={() => handleVote('yes')}>
              {t(lang, 'case.feedback.yes')}
            </button>
            <button type="button" className="btn-secondary feedback-btn" onClick={() => handleVote('partial')}>
              {t(lang, 'case.feedback.partial')}
            </button>
            <button type="button" className="btn-secondary feedback-btn" onClick={() => handleVote('no')}>
              {t(lang, 'case.feedback.no')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
