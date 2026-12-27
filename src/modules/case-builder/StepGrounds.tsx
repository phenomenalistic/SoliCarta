import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconCheck } from '../../ui/Icons';
import { EditorialSection } from './EditorialSection';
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
  id, lang, legend, ids, selectedIds, keyPrefix, onToggle
}: {
  id?: string; lang: Lang; legend: string; ids: readonly T[]; selectedIds: T[]; keyPrefix: string; onToggle: (id: T) => void;
}) {
  return (
    <fieldset id={id} className="case-fieldset">
      <legend>{legend}</legend>
      <div className="chips-wrap">
        {ids.map((itemId) => {
          const selected = selectedIds.includes(itemId);
          return (
            <button
              key={itemId}
              type="button"
              className={`chip-btn ${selected ? 'is-selected' : ''}`.trim()}
              aria-pressed={selected}
              onClick={() => onToggle(itemId)}
            >
              <span className="chip-checkbox" aria-hidden="true">
                {selected && <IconCheck size={12} strokeWidth={2.8} />}
              </span>
              <span className="chip-label">{t(lang, `${keyPrefix}.${itemId}`)}</span>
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
    <div>
      <header className="ed-step-header">
        <h1 className="ed-step-title">{t(lang, 'case.grounds.title')}</h1>
        <p className="ed-step-sub">{t(lang, 'case.grounds.hint')}</p>
      </header>

      <EditorialSection title={t(lang, 'case.grounds.secLegal')} first>
        <div className="editorial-note">
          <strong>{t(lang, 'case.rights.toggle')}</strong>
          <ul>
            <li>{t(lang, 'case.rights.p1')}</li>
            <li>{t(lang, 'case.rights.p2')}</li>
            <li>{t(lang, 'case.rights.p3')}</li>
          </ul>
        </div>

        <ChipsGroup
          id="field-grounds-categories"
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
      </EditorialSection>

      <EditorialSection title={t(lang, 'case.grounds.secThreat')}>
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
      </EditorialSection>

      <EditorialSection title={t(lang, 'case.grounds.secProtection')}>
        <fieldset id="field-state-protection" className="case-fieldset">
          <legend>{t(lang, 'case.grounds.protectionModeLabel')} *</legend>
          <div className="radio-grid">
            {STATE_PROTECTION_MODES.map((mode) => {
              const active = grounds.stateProtectionTried === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  className={`radio-row ${active ? 'is-selected' : ''}`.trim()}
                  aria-pressed={active}
                  onClick={() => onChange({ ...grounds, stateProtectionTried: mode })}
                >
                  <span className="radio-dot" aria-hidden="true" />
                  <span>{t(lang, `case.protection.${mode}`)}</span>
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
          <textarea id="field-internal-flight" rows={3} value={grounds.internalFlightReason} onChange={(e) => onChange({ ...grounds, internalFlightReason: e.target.value })} placeholder={t(lang, 'case.grounds.internalFlightPh')} />
        </label>
      </EditorialSection>

      <EditorialSection title={t(lang, 'case.grounds.secReturnRisk')} culmination>
        <label className="case-field">
          <span>{t(lang, 'case.grounds.returnFear')} *</span>
          <textarea id="field-return-fear" rows={6} className="textarea-culmination" value={grounds.returnFearDetails} onChange={(e) => onChange({ ...grounds, returnFearDetails: e.target.value })} placeholder={t(lang, 'case.grounds.returnFearPh')} />
        </label>
      </EditorialSection>
    </div>
  );
}
