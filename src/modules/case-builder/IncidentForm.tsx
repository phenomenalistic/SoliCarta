import type { FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconPlus } from '../../ui/Icons';
import type { Incident } from './schema';

export type IncidentDraft = Omit<Incident, 'id'>;

interface Props {
  lang: Lang;
  draft: IncidentDraft;
  editing: boolean;
  onPatch: <K extends keyof IncidentDraft>(key: K, val: IncidentDraft[K]) => void;
  onSubmit: (e: FormEvent) => void;
  onCancelEdit: () => void;
}

export function IncidentForm({ lang, draft, editing, onPatch, onSubmit, onCancelEdit }: Props) {
  return (
    <form className="case-form-grid" onSubmit={onSubmit}>
      <div className="case-form-row">
        <label>
          {t(lang, 'case.incidents.date')} *
          <input
            value={draft.date}
            onChange={(e) => onPatch('date', e.target.value)}
            placeholder="2025-10-14"
          />
        </label>
        <div className="precision-toggle">
          <button
            type="button"
            className={draft.datePrecision === 'exact' ? 'active' : ''}
            onClick={() => onPatch('datePrecision', 'exact')}
          >
            {t(lang, 'case.incidents.precisionExact')}
          </button>
          <button
            type="button"
            className={draft.datePrecision === 'approx' ? 'active' : ''}
            onClick={() => onPatch('datePrecision', 'approx')}
          >
            {t(lang, 'case.incidents.precisionApprox')}
          </button>
        </div>
      </div>

      <fieldset className="case-fieldset">
        <legend>{t(lang, 'case.incidents.sourceLabel')}</legend>
        <div className="precision-toggle">
          <button
            type="button"
            className={draft.sourceType === 'firsthand' ? 'active' : ''}
            aria-pressed={draft.sourceType === 'firsthand'}
            onClick={() => onPatch('sourceType', 'firsthand')}
          >
            {t(lang, 'case.incidents.sourceFirsthand')}
          </button>
          <button
            type="button"
            className={draft.sourceType === 'secondhand' ? 'active' : ''}
            aria-pressed={draft.sourceType === 'secondhand'}
            onClick={() => onPatch('sourceType', 'secondhand')}
          >
            {t(lang, 'case.incidents.sourceSecondhand')}
          </button>
        </div>
      </fieldset>

      <div className="case-form-row">
        <label>
          {t(lang, 'case.incidents.place')}
          <input value={draft.place} onChange={(e) => onPatch('place', e.target.value)} />
        </label>
        <label>
          {t(lang, 'case.incidents.actor')}
          <input value={draft.actor} onChange={(e) => onPatch('actor', e.target.value)} />
        </label>
      </div>

      <label>
        {t(lang, 'case.incidents.facts')} *
        <textarea
          rows={3}
          required
          value={draft.facts}
          onChange={(e) => onPatch('facts', e.target.value)}
          placeholder={t(lang, 'case.incidents.factsPh')}
        />
      </label>

      <label>
        {t(lang, 'case.incidents.witnesses')}
        <input
          value={draft.witnesses}
          onChange={(e) => onPatch('witnesses', e.target.value)}
          placeholder={t(lang, 'case.incidents.witnessesPh')}
        />
      </label>

      <label>
        {t(lang, 'case.incidents.police')}
        <textarea
          rows={2}
          value={draft.policeResponse}
          onChange={(e) => onPatch('policeResponse', e.target.value)}
          placeholder={t(lang, 'case.incidents.policePh')}
        />
      </label>

      <label>
        {t(lang, 'case.incidents.evidence')}
        <input
          value={draft.evidenceNote}
          onChange={(e) => onPatch('evidenceNote', e.target.value)}
          placeholder={t(lang, 'case.incidents.evidencePh')}
        />
      </label>

      <div className="vault-btn-row">
        <button type="submit" className="btn-primary btn-full">
          <IconPlus size={16} />
          <span>{t(lang, editing ? 'case.incidents.updateBtn' : 'case.incidents.addBtn')}</span>
        </button>
        {editing && (
          <button type="button" className="btn-secondary" onClick={onCancelEdit}>
            {t(lang, 'case.vault.cancelBtn')}
          </button>
        )}
      </div>
    </form>
  );
}
