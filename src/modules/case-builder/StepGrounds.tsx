import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconCheck } from '../../ui/Icons';
import {
  GROUND_IDS,
  PERSECUTOR_TYPES,
  STATE_PROTECTION_MODES,
  type CaseGrounds,
  type GroundId
} from './schema';

interface Props {
  lang: Lang;
  grounds: CaseGrounds;
  onChange: (next: CaseGrounds) => void;
}

export function StepGrounds({ lang, grounds, onChange }: Props) {
  const toggleGround = (id: GroundId) => {
    const exists = grounds.categories.includes(id);
    const categories = exists
      ? grounds.categories.filter((c) => c !== id)
      : [...grounds.categories, id];
    onChange({ ...grounds, categories });
  };

  return (
    <div className="case-step-card">
      <h2 className="case-step-title">{t(lang, 'case.grounds.title')}</h2>
      <p className="case-step-hint">{t(lang, 'case.grounds.hint')}</p>

      <div className="case-form-grid">
        <fieldset className="case-fieldset">
          <legend>{t(lang, 'case.grounds.categoriesLabel')} *</legend>
          <div className="chips-grid">
            {GROUND_IDS.map((id) => {
              const selected = grounds.categories.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  className={`chip-btn ${selected ? 'is-selected' : ''}`.trim()}
                  aria-pressed={selected}
                  onClick={() => toggleGround(id)}
                >
                  <span className="chip-check">{selected && <IconCheck size={14} />}</span>
                  <span className="chip-label">{t(lang, `case.ground.${id}`)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="case-fieldset">
          <legend>{t(lang, 'case.grounds.persecutorLabel')}</legend>
          <div className="case-radio-stack">
            {PERSECUTOR_TYPES.map((ptype) => {
              const active = grounds.persecutorType === ptype;
              return (
                <button
                  key={ptype}
                  type="button"
                  className={`case-select-pill ${active ? 'is-selected' : ''}`.trim()}
                  aria-pressed={active}
                  onClick={() => onChange({ ...grounds, persecutorType: ptype })}
                >
                  {t(lang, `case.persecutor.${ptype}`)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="case-fieldset">
          <legend>{t(lang, 'case.grounds.protectionModeLabel')} *</legend>
          <div className="case-radio-stack">
            {STATE_PROTECTION_MODES.map((mode) => {
              const active = grounds.stateProtectionTried === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  className={`case-select-pill ${active ? 'is-selected' : ''}`.trim()}
                  aria-pressed={active}
                  onClick={() => onChange({ ...grounds, stateProtectionTried: mode })}
                >
                  {t(lang, `case.protection.${mode}`)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label>
          {t(lang, 'case.grounds.protectionDetails')} *
          <textarea
            rows={4}
            value={grounds.stateProtectionDetails}
            onChange={(e) => onChange({ ...grounds, stateProtectionDetails: e.target.value })}
            placeholder={t(lang, 'case.grounds.protectionDetailsPh')}
          />
        </label>

        <label>
          {t(lang, 'case.grounds.internalFlight')}
          <textarea
            rows={3}
            value={grounds.internalFlightReason}
            onChange={(e) => onChange({ ...grounds, internalFlightReason: e.target.value })}
            placeholder={t(lang, 'case.grounds.internalFlightPh')}
          />
        </label>
      </div>
    </div>
  );
}
