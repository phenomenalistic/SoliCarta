import { useEffect, useState } from 'react';
import { composeScenarioCard, type ComposedCard } from '../../engine/composer';
import { t } from '../../engine/content';
import type { SearchHit } from '../../engine/search';
import type { Lang, Scenario } from '../../engine/schema';
import type { OfflineState } from '../../pwa/offline';
import { trackEvent } from '../../telemetry/beacon';
import { IconArrowLeft, IconChevronRight, ScenarioIcon } from '../../ui/Icons';
import { BridgeFlow } from './BridgeFlow';
import { ChipsStepView } from './ChipsStepView';
import { EmergencyHomeView } from './EmergencyHomeView';
import { OfficerCardView } from './OfficerCardView';

interface Props {
  lang: Lang;
  offlineState: OfflineState;
  onGlassModeChange: (active: boolean) => void;
  onOpenStats: () => void;
  onOpenAbout: () => void;
}

export function EmergencyFlow({
  lang,
  offlineState,
  onGlassModeChange,
  onOpenStats,
  onOpenAbout
}: Props) {
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [bridgeOpen, setBridgeOpen] = useState(false);
  const [activeCard, setActiveCard] = useState<{ card: ComposedCard; tag: string } | null>(null);

  const isGlassActive = activeCard !== null;
  const currentStepId = history[history.length - 1] ?? '';

  useEffect(() => {
    onGlassModeChange(isGlassActive);
    return () => onGlassModeChange(false);
  }, [isGlassActive, onGlassModeChange]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [scenario?.id, currentStepId, bridgeOpen, isGlassActive]);

  const resetAll = () => {
    setScenario(null);
    setHistory([]);
    setSelectedChips([]);
    setBridgeOpen(false);
    setActiveCard(null);
  };

  const openScenario = (item: Scenario) => {
    setScenario(item);
    setHistory([item.startStep]);
    setSelectedChips([]);
    setBridgeOpen(false);
    setActiveCard(null);
    trackEvent({ event: 'scenario_start', module: 'emergency', scenario_id: item.id, lang });
  };

  const openSearchHit = (hit: SearchHit) => {
    const item = hit.scenario;
    setScenario(item);
    setHistory(hit.stepPath);
    setSelectedChips([]);
    setBridgeOpen(false);
    trackEvent({ event: 'scenario_start', module: 'emergency', scenario_id: item.id, lang });
    if (hit.directCardId && item.cards[hit.directCardId]) {
      const composed = composeScenarioCard(item.cards[hit.directCardId], [], []);
      const tag = `${item.id}:${hit.directCardId}`;
      setActiveCard({ card: composed, tag });
      trackEvent({ event: 'card_shown', module: 'emergency', scenario_id: tag, lang });
    } else {
      setActiveCard(null);
    }
  };

  const stepBack = () => {
    if (history.length <= 1) { resetAll(); return; }
    setSelectedChips([]);
    setHistory((prev) => prev.slice(0, -1));
  };

  if (activeCard) {
    return (
      <OfficerCardView
        lang={lang}
        scenarioId={activeCard.tag}
        card={activeCard.card}
        onBack={() => setActiveCard(null)}
      />
    );
  }

  if (bridgeOpen) {
    return (
      <BridgeFlow
        lang={lang}
        onCancel={() => setBridgeOpen(false)}
        onComplete={(card, tag) => {
          setActiveCard({ card, tag });
          trackEvent({ event: 'card_shown', module: 'emergency', scenario_id: tag, lang });
        }}
      />
    );
  }

  const currentStep = scenario && currentStepId ? scenario.steps[currentStepId] : null;

  if (scenario && currentStep) {
    if (currentStep.kind === 'chips') {
      return (
        <ChipsStepView
          lang={lang}
          icon={scenario.icon}
          step={currentStep}
          selectedIds={selectedChips}
          onToggle={(id) =>
            setSelectedChips((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
          }
          onBack={stepBack}
          onSubmit={() => {
            const base = scenario.cards[currentStep.nextCard];
            if (!base) return;
            const composed = composeScenarioCard(base, currentStep.chips, selectedChips);
            const tag = `${scenario.id}:${currentStep.nextCard}`;
            setActiveCard({ card: composed, tag });
            trackEvent({ event: 'card_shown', module: 'emergency', scenario_id: tag, lang });
          }}
        />
      );
    }

    return (
      <section className="quiz-view">
        <button type="button" className="btn-back" onClick={stepBack}>
          <IconArrowLeft size={18} />
          <span>{history.length === 1 ? t(lang, 'nav.home') : t(lang, 'nav.back')}</span>
        </button>

        <div className="quiz-head">
          <span className={`scenario-badge badge-${scenario.icon}`}>
            <ScenarioIcon id={scenario.icon} size={22} />
          </span>
          <h1 className="quiz-question">{t(lang, currentStep.questionKey)}</h1>
        </div>

        <div className="options-stack">
          {currentStep.options.map((opt) => (
            <button
              key={opt.labelKey}
              type="button"
              className="option-btn"
              onClick={() => {
                if (opt.nextCard && scenario.cards[opt.nextCard]) {
                  const composed = composeScenarioCard(scenario.cards[opt.nextCard], [], []);
                  const tag = `${scenario.id}:${opt.nextCard}`;
                  setActiveCard({ card: composed, tag });
                  trackEvent({ event: 'card_shown', module: 'emergency', scenario_id: tag, lang });
                } else if (opt.nextStep) {
                  setSelectedChips([]);
                  setHistory((prev) => [...prev, opt.nextStep!]);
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
    <EmergencyHomeView
      lang={lang}
      offlineState={offlineState}
      onSelectScenario={openScenario}
      onSelectSearchHit={openSearchHit}
      onOpenBridge={() => {
        setBridgeOpen(true);
        trackEvent({ event: 'scenario_start', module: 'emergency', scenario_id: 'bridge', lang });
      }}
      onOpenStats={onOpenStats}
      onOpenAbout={onOpenAbout}
    />
  );
}
