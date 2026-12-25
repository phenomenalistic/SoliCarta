import { useState } from 'react';
import { composeBridgeCard, type ComposedCard } from '../../engine/composer';
import { BRIDGE_CONFIG, t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconArrowLeft, IconBridge, IconCheck, IconChevronRight } from '../../ui/Icons';

interface Props {
  lang: Lang;
  onCancel: () => void;
  onComplete: (card: ComposedCard, scenarioTag: string) => void;
}

export function BridgeFlow({ lang, onCancel, onComplete }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [recipientId, setRecipientId] = useState<string>('');
  const [needIds, setNeedIds] = useState<string[]>([]);

  const toggleNeed = (id: string) => {
    setNeedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBack = () => {
    if (step === 1) onCancel();
    else setStep((step - 1) as 1 | 2);
  };

  const finish = (urgencyId: string) => {
    const card = composeBridgeCard(BRIDGE_CONFIG, recipientId, needIds, urgencyId);
    onComplete(card, `bridge:${recipientId}:${urgencyId}`);
  };

  return (
    <section className="quiz-view">
      <button type="button" className="btn-back" onClick={handleBack}>
        <IconArrowLeft size={18} />
        <span>{step === 1 ? t(lang, 'nav.home') : t(lang, 'nav.back')}</span>
      </button>

      <div className="quiz-head">
        <span className="scenario-badge badge-other">
          <IconBridge size={22} />
        </span>
        <h1 className="quiz-question">
          {step === 1 && t(lang, 'bridge.step1')}
          {step === 2 && t(lang, 'bridge.step2')}
          {step === 3 && t(lang, 'bridge.step3')}
        </h1>
      </div>

      {step === 1 && (
        <div className="options-stack">
          {BRIDGE_CONFIG.recipients.map((rec) => (
            <button
              key={rec.id}
              type="button"
              className="option-btn"
              onClick={() => {
                setRecipientId(rec.id);
                setStep(2);
              }}
            >
              <span>{t(lang, rec.labelKey)}</span>
              <IconChevronRight size={20} className="option-chevron" />
            </button>
          ))}
        </div>
      )}

      {step === 2 && (
        <>
          <div className="chips-grid" role="group" aria-label={t(lang, 'bridge.step2')}>
            {BRIDGE_CONFIG.needs.map((need) => {
              const active = needIds.includes(need.id);
              return (
                <button
                  key={need.id}
                  type="button"
                  className={`chip-btn ${active ? 'is-selected' : ''}`.trim()}
                  aria-pressed={active}
                  onClick={() => toggleNeed(need.id)}
                >
                  <span className="chip-check" aria-hidden="true">
                    {active && <IconCheck size={14} />}
                  </span>
                  <span className="chip-label">{t(lang, need.labelKey)}</span>
                </button>
              );
            })}
          </div>
          <div className="chips-footer">
            <button
              type="button"
              className="btn-primary btn-full"
              disabled={needIds.length === 0}
              onClick={() => setStep(3)}
            >
              {t(lang, 'bridge.next')}
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <div className="options-stack">
          {BRIDGE_CONFIG.urgencies.map((urg) => (
            <button
              key={urg.id}
              type="button"
              className="option-btn"
              onClick={() => finish(urg.id)}
            >
              <span>{t(lang, urg.labelKey)}</span>
              <IconChevronRight size={20} className="option-chevron" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
