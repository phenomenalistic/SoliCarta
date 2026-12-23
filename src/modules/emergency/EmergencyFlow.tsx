import { useState } from 'react';
import { SCENARIOS, t } from '../../engine/content';
import type { Lang, Scenario } from '../../engine/schema';
import { trackEvent } from '../../telemetry/beacon';
import { OfficerCardView } from './OfficerCardView';

interface Props {
  lang: Lang;
}

export function EmergencyFlow({ lang }: Props) {
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [stepId, setStepId] = useState<string | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);

  const openScenario = (item: Scenario) => {
    setScenario(item);
    setStepId(item.startStep);
    setCardId(null);
    trackEvent({ event: 'scenario_start', module: 'emergency', scenario_id: item.id, lang });
  };

  const reset = () => {
    setScenario(null);
    setStepId(null);
    setCardId(null);
  };

  if (scenario && cardId && scenario.cards[cardId]) {
    return (
      <OfficerCardView
        lang={lang}
        scenarioId={`${scenario.id}:${cardId}`}
        card={scenario.cards[cardId]}
        onBack={() => setCardId(null)}
      />
    );
  }

  if (scenario && stepId && scenario.steps[stepId]) {
    const step = scenario.steps[stepId];
    return (
      <section className="quiz-view">
        <button className="btn-secondary" onClick={reset}>← {t(lang, 'nav.home')}</button>
        <h2 className="quiz-question">{scenario.icon} {t(lang, step.questionKey)}</h2>
        <div className="options-stack">
          {step.options.map((opt) => (
            <button
              key={opt.labelKey}
              className="option-btn"
              onClick={() => {
                if (opt.nextCard) {
                  setCardId(opt.nextCard);
                  trackEvent({
                    event: 'card_shown',
                    module: 'emergency',
                    scenario_id: `${scenario.id}:${opt.nextCard}`,
                    lang
                  });
                } else if (opt.nextStep) {
                  setStepId(opt.nextStep);
                }
              }}
            >
              {t(lang, opt.labelKey)}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="home-view">
      <div className="badge-offline">● {t(lang, 'home.offlineBadge')}</div>
      <h1>{t(lang, 'home.title')}</h1>
      <p className="subtitle">{t(lang, 'home.subtitle')}</p>

      <div className="scenario-grid">
        {SCENARIOS.map((item) => (
          <button key={item.id} className="scenario-card" onClick={() => openScenario(item)}>
            <span className="scenario-icon">{item.icon}</span>
            <div>
              <strong>{t(lang, item.titleKey)}</strong>
              <span>{t(lang, item.subtitleKey)}</span>
            </div>
          </button>
        ))}
      </div>

      <a className="btn-call-112" href="tel:112">📞 {t(lang, 'home.call112')}</a>
      <p className="disclaimer">{t(lang, 'card.disclaimer')}</p>
    </section>
  );
}
