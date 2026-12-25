import { useEffect, useState } from 'react';
import { SCENARIOS, t } from '../../engine/content';
import type { Lang, Scenario } from '../../engine/schema';
import type { OfflineState } from '../../pwa/offline';
import { trackEvent } from '../../telemetry/beacon';
import { IconArrowLeft, IconChevronRight, IconPhone, ScenarioIcon } from '../../ui/Icons';
import { OfflineBadge } from '../../ui/StatusBanners';
import { OfficerCardView } from './OfficerCardView';

interface Props {
  lang: Lang;
  offlineState: OfflineState;
  onGlassModeChange: (active: boolean) => void;
}

export function EmergencyFlow({ lang, offlineState, onGlassModeChange }: Props) {
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [stepId, setStepId] = useState<string | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);

  const isGlassActive = Boolean(scenario && cardId && scenario.cards[cardId]);

  useEffect(() => {
    onGlassModeChange(isGlassActive);
    return () => onGlassModeChange(false);
  }, [isGlassActive, onGlassModeChange]);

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
        <button type="button" className="btn-back" onClick={reset}>
          <IconArrowLeft size={18} />
          <span>{t(lang, 'nav.home')}</span>
        </button>

        <div className="quiz-head">
          <span className={`scenario-badge badge-${scenario.icon}`}>
            <ScenarioIcon id={scenario.icon} size={22} />
          </span>
          <h1 className="quiz-question">{t(lang, step.questionKey)}</h1>
        </div>

        <div className="options-stack">
          {step.options.map((opt) => (
            <button
              key={opt.labelKey}
              type="button"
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
              <span>{t(lang, opt.labelKey)}</span>
              <IconChevronRight size={20} className="option-chevron" />
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="home-view">
      <div className="home-status-row">
        <OfflineBadge lang={lang} state={offlineState} />
      </div>

      <h1 className="page-title">{t(lang, 'home.title')}</h1>
      <p className="subtitle">{t(lang, 'home.subtitle')}</p>

      <div className="scenario-grid">
        {SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="scenario-card"
            onClick={() => openScenario(item)}
          >
            <span className={`scenario-badge badge-${item.icon}`}>
              <ScenarioIcon id={item.icon} size={24} />
            </span>
            <div className="scenario-text">
              <strong>{t(lang, item.titleKey)}</strong>
              <span>{t(lang, item.subtitleKey)}</span>
            </div>
            <IconChevronRight size={20} className="scenario-chevron" />
          </button>
        ))}
      </div>

      <a className="btn-call-112" href="tel:112">
        <IconPhone size={20} />
        <span>{t(lang, 'home.call112')}</span>
      </a>
      <p className="disclaimer">{t(lang, 'card.disclaimer')}</p>
    </section>
  );
}
