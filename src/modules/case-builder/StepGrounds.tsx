import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconCheck, IconChevronDown, IconInfo } from '../../ui/Icons';
import {
  GROUND_IDS,
  PERSECUTION_FORM_IDS,
  PERSECUTOR_ACTOR_IDS,
  STATE_PROTECTION_MODES,
  type CaseGrounds,
  type GroundId
} from './schema';
import { SogiescRemovePrompt, SogiescSection } from './SogiescSection';

interface Props {
  lang: Lang;
  grounds: CaseGrounds;
  onChange: (next: CaseGrounds) => void;
}

function toggleItem<T extends string>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((v) => v !== item) : [...list, item];
}

function ChipsGroup<T extends string>({
  lang, legend, ids, selectedIds, keyPrefix, onToggle
}: {
  lang: Lang; legend: string; ids: readonly T[]; selectedIds: T[]; keyPrefix: string; onToggle: (id: T) => void;
}) {
  return (
    <fieldset className="case-fieldset">
      <legend>{legend}</legend>
      <div className="chips-grid">
        {ids.map((id) => {
          const selected = selectedIds.includes(id);
          return (
            <button
              key={id}
              type="button"
              className={`chip-btn ${selected ? 'is-selected' : ''}`.trim()}
              aria-pressed={selected}
              onClick={() => onToggle(id)}
            >
              <span className="chip-check">{selected && <IconCheck size={13} />}</span>
              <span className="chip-label">{t(lang, `${keyPrefix}.${id}`)}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function StepGrounds({ lang, grounds, onChange }: Props) {
  const [confirmLgtbiRemove, setConfirmLgtbiRemove] = useState(false);
  const showSogiesc = grounds.categories.includes('psg_lgtbi');
  const hasSogiescText =
    Boolean(grounds.sogiescTrajectory.trim()) || Boolean(grounds.delayedDisclosureReason.trim());

  const handleToggleCategory = (id: GroundId) => {
    const selected = grounds.categories.includes(id);
    if (id === 'psg_lgtbi' && selected && hasSogiescText) {
      setConfirmLgtbiRemove(true);
      return;
    }
    setConfirmLgtbiRemove(false);
    onChange({ ...grounds, categories: toggleItem(grounds.categories, id) });
  };

  return (
    <div className="case-step-section">
      <h2 className="case-step-title">{t(lang, 'case.grounds.title')}</h2>
      <p className="case-step-hint">{t(lang, 'case.grounds.hint')}</p>

      <details className="case-rights-tip">
        <summary>
          <span className="rights-summary-left">
            <IconInfo size={16} />
            <span>{t(lang, 'case.rights.toggle')}</span>
          </span>
          <IconChevronDown size={15} className="details-caret" />
        </summary>
        <ul>
          <li>{t(lang, 'case.rights.p1')}</li>
          <li>{t(lang, 'case.rights.p2')}</li>
          <li>{t(lang, 'case.rights.p3')}</li>
        </ul>
      </details>

      <div className="case-form-grid">
        <ChipsGroup
          lang={lang}
          legend={`${t(lang, 'case.grounds.categoriesLabel')} *`}
          ids={GROUND_IDS}
          selectedIds={grounds.categories}
          keyPrefix="case.ground"
          onToggle={handleToggleCategory}
        />

        {confirmLgtbiRemove && (
          <SogiescRemovePrompt
            lang={lang}
            onClearAndRemove={() => {
              setConfirmLgtbiRemove(false);
              onChange({
                ...grounds,
                categories: grounds.categories.filter((c) => c !== 'psg_lgtbi'),
                sogiescTrajectory: '',
                delayedDisclosureReason: ''
              });
            }}
            onKeepInVault={() => {
              setConfirmLgtbiRemove(false);
              onChange({ ...grounds, categories: grounds.categories.filter((c) => c !== 'psg_lgtbi') });
            }}
            onCancel={() => setConfirmLgtbiRemove(false)}
          />
        )}

        {showSogiesc && <SogiescSection lang={lang} grounds={grounds} onChange={onChange} />}

        <ChipsGroup
          lang={lang}
          legend={t(lang, 'case.grounds.persecutorLabel')}
          ids={PERSECUTOR_ACTOR_IDS}
          selectedIds={grounds.persecutorActors}
          keyPrefix="case.actor"
          onToggle={(id) => onChange({ ...grounds, persecutorActors: toggleItem(grounds.persecutorActors, id) })}
        />

        <ChipsGroup
          lang={lang}
          legend={t(lang, 'case.grounds.formsLabel')}
          ids={PERSECUTION_FORM_IDS}
          selectedIds={grounds.persecutionForms}
          keyPrefix="case.form"
          onToggle={(id) => onChange({ ...grounds, persecutionForms: toggleItem(grounds.persecutionForms, id) })}
        />

        <label className="case-field">
          <span>{t(lang, 'case.grounds.surPlace')}</span>
          <textarea rows={3} value={grounds.surPlaceDetails} onChange={(e) => onChange({ ...grounds, surPlaceDetails: e.target.value })} placeholder={t(lang, 'case.grounds.surPlacePh')} />
        </label>

        <fieldset className="case-fieldset">
          <legend>{t(lang, 'case.grounds.protectionModeLabel')} *</legend>
          <div className="seg-stack">
            {STATE_PROTECTION_MODES.map((mode) => {
              const active = grounds.stateProtectionTried === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  className={`seg-stack-btn ${active ? 'is-selected' : ''}`.trim()}
                  aria-pressed={active}
                  onClick={() => onChange({ ...grounds, stateProtectionTried: mode })}
                >
                  {t(lang, `case.protection.${mode}`)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="case-field">
          <span>{t(lang, 'case.grounds.protectionDetails')} *</span>
          <textarea rows={3} value={grounds.stateProtectionDetails} onChange={(e) => onChange({ ...grounds, stateProtectionDetails: e.target.value })} placeholder={t(lang, 'case.grounds.protectionDetailsPh')} />
        </label>

        <label className="case-field">
          <span>{t(lang, 'case.grounds.internalFlight')}</span>
          <textarea rows={3} value={grounds.internalFlightReason} onChange={(e) => onChange({ ...grounds, internalFlightReason: e.target.value })} placeholder={t(lang, 'case.grounds.internalFlightPh')} />
        </label>

        <label className="case-field">
          <span>{t(lang, 'case.grounds.returnFear')} *</span>
          <textarea rows={4} value={grounds.returnFearDetails} onChange={(e) => onChange({ ...grounds, returnFearDetails: e.target.value })} placeholder={t(lang, 'case.grounds.returnFearPh')} />
        </label>
      </div>
    </div>
  );
}
