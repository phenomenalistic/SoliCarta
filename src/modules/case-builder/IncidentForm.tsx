import type { FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconArrowRight, IconPlus } from '../../ui/Icons';
import { isValidPartialDate } from './gapChecker';
import type { IncidentDraft } from './schema';

export type { IncidentDraft } from './schema';

interface Props {
  lang: Lang;
  draft: IncidentDraft;
  editing: boolean;
  onPatch: <K extends keyof IncidentDraft>(key: K, val: IncidentDraft[K]) => void;
  onSubmit: (e: FormEvent) => void;
  onCancelEdit: () => void;
  onGoToEvidence: () => void;
}

export function IncidentForm({
  lang,
  draft,
  editing,
  onPatch,
  onSubmit,
  onCancelEdit,
  onGoToEvidence
}: Props) {
  const dateInvalid = draft.date.trim().length > 0 && !isValidPartialDate(draft.date);

  return (
    <form className="ed-content" onSubmit={onSubmit}>
      <div className="case-form-row">
        <label className="case-field">
          <span>{t(lang, 'case.incidents.date')} *</span>
          <input
            value={draft.date}
            aria-invalid={dateInvalid || undefined}
            onChange={(e) => onPatch('date', e.target.value)}
            placeholder="2025-10-14"
          />
          {dateInvalid && (
            <span className="field-inline-error" role="alert">
              {t(lang, 'case.incidents.dateInvalid')}
            </span>
          )}
        </label>
        <div className="incident-precision-wrap">
          <div className="seg-matrix cols-2">
            <button
              type="button"
              className={`seg-cell ${draft.datePrecision === 'exact' ? 'is-active' : ''}`.trim()}
              aria-pressed={draft.datePrecision === 'exact'}
              onClick={() => onPatch('datePrecision', 'exact')}
            >
              {t(lang, 'case.incidents.precisionExact')}
            </button>
            <button
              type="button"
              className={`seg-cell ${draft.datePrecision === 'approx' ? 'is-active' : ''}`.trim()}
              aria-pressed={draft.datePrecision === 'approx'}
              onClick={() => onPatch('datePrecision', 'approx')}
            >
              {t(lang, 'case.incidents.precisionApprox')}
            </button>
          </div>
        </div>
      </div>

      <fieldset className="case-fieldset">
        <legend>{t(lang, 'case.incidents.sourceLabel')}</legend>
        <div className="seg-matrix cols-2">
          <button
            type="button"
            className={`seg-cell ${draft.sourceType === 'firsthand' ? 'is-active' : ''}`.trim()}
            aria-pressed={draft.sourceType === 'firsthand'}
            onClick={() => onPatch('sourceType', 'firsthand')}
          >
            {t(lang, 'case.incidents.sourceFirsthand')}
          </button>
          <button
            type="button"
            className={`seg-cell ${draft.sourceType === 'secondhand' ? 'is-active' : ''}`.trim()}
            aria-pressed={draft.sourceType === 'secondhand'}
            onClick={() => onPatch('sourceType', 'secondhand')}
          >
            {t(lang, 'case.incidents.sourceSecondhand')}
          </button>
        </div>
      </fieldset>

      <div className="case-form-row">
        <label className="case-field">
          <span>{t(lang, 'case.incidents.place')}</span>
          <input value={draft.place} onChange={(e) => onPatch('place', e.target.value)} />
        </label>
        <label className="case-field">
          <span>{t(lang, 'case.incidents.actor')}</span>
          <input value={draft.actor} onChange={(e) => onPatch('actor', e.target.value)} />
        </label>
      </div>

      <label className="case-field">
        <span>{t(lang, 'case.incidents.facts')} *</span>
        <textarea
          rows={4}
          required
          value={draft.facts}
          onChange={(e) => onPatch('facts', e.target.value)}
          placeholder={t(lang, 'case.incidents.factsPh')}
        />
      </label>

      <label className="case-field">
        <span>{t(lang, 'case.incidents.witnesses')}</span>
        <input
          value={draft.witnesses}
          onChange={(e) => onPatch('witnesses', e.target.value)}
          placeholder={t(lang, 'case.incidents.witnessesPh')}
        />
      </label>

      <label className="case-field">
        <span>{t(lang, 'case.incidents.police')}</span>
        <textarea
          rows={3}
          value={draft.policeResponse}
          onChange={(e) => onPatch('policeResponse', e.target.value)}
          placeholder={t(lang, 'case.incidents.policePh')}
        />
      </label>

      <div className="case-field">
        <label className="case-field">
          <span>{t(lang, 'case.incidents.evidence')}</span>
          <input
            value={draft.evidenceNote}
            onChange={(e) => onPatch('evidenceNote', e.target.value)}
            placeholder={t(lang, 'case.incidents.evidencePh')}
          />
        </label>
        <button type="button" className="inline-step-link" onClick={onGoToEvidence}>
          <span>{t(lang, 'case.incidents.goToEvidenceBtn')}</span>
          <IconArrowRight size={14} />
        </button>
      </div>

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
