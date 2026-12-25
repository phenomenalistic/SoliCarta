import { t } from '../../engine/content';
import type { ChipsStep, Lang, ScenarioIconId } from '../../engine/schema';
import { IconArrowLeft, IconCheck, ScenarioIcon } from '../../ui/Icons';

interface Props {
  lang: Lang;
  icon: ScenarioIconId;
  step: ChipsStep;
  selectedIds: string[];
  onToggle: (chipId: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}

export function ChipsStepView({
  lang,
  icon,
  step,
  selectedIds,
  onToggle,
  onBack,
  onSubmit
}: Props) {
  const selectedSet = new Set(selectedIds);

  return (
    <section className="quiz-view">
      <button type="button" className="btn-back" onClick={onBack}>
        <IconArrowLeft size={18} />
        <span>{t(lang, 'nav.back')}</span>
      </button>

      <div className="quiz-head">
        <span className={`scenario-badge badge-${icon}`}>
          <ScenarioIcon id={icon} size={22} />
        </span>
        <h1 className="quiz-question">{t(lang, step.questionKey)}</h1>
      </div>

      <p className="chips-hint">{t(lang, step.hintKey)}</p>

      <div className="chips-grid" role="group" aria-label={t(lang, step.questionKey)}>
        {step.chips.map((chip) => {
          const active = selectedSet.has(chip.id);
          return (
            <button
              key={chip.id}
              type="button"
              className={`chip-btn ${active ? 'is-selected' : ''}`.trim()}
              aria-pressed={active}
              onClick={() => onToggle(chip.id)}
            >
              <span className="chip-check" aria-hidden="true">
                {active && <IconCheck size={14} />}
              </span>
              <span className="chip-label">{t(lang, chip.labelKey)}</span>
            </button>
          );
        })}
      </div>

      <div className="chips-footer">
        {selectedIds.length > 0 && (
          <p className="chips-counter">
            {t(lang, 'chips.selectedCount')}: <strong>{selectedIds.length}</strong>
          </p>
        )}
        <button type="button" className="btn-primary btn-full" onClick={onSubmit}>
          {t(lang, 'chips.continue')}
        </button>
      </div>
    </section>
  );
}
