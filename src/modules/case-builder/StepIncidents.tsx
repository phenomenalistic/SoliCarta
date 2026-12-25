import { useState, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconPlus, IconSort } from '../../ui/Icons';
import { sortIncidentsChronologically } from './gapChecker';
import { IncidentCardList } from './IncidentCardList';
import type { Incident } from './schema';

interface Props {
  lang: Lang;
  incidents: Incident[];
  onChange: (next: Incident[]) => void;
}

const EMPTY_DRAFT: Omit<Incident, 'id'> = {
  date: '',
  datePrecision: 'approx',
  place: '',
  actor: '',
  facts: '',
  policeResponse: '',
  evidenceNote: ''
};

export function StepIncidents({ lang, incidents, onChange }: Props) {
  const [draft, setDraft] = useState<Omit<Incident, 'id'>>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);

  const patch = <K extends keyof Omit<Incident, 'id'>>(key: K, val: Omit<Incident, 'id'>[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.facts.trim()) return;
    const cleaned = {
      ...draft,
      date: draft.date.trim(),
      place: draft.place.trim(),
      actor: draft.actor.trim(),
      facts: draft.facts.trim(),
      policeResponse: draft.policeResponse.trim(),
      evidenceNote: draft.evidenceNote.trim()
    };
    if (editingId) {
      onChange(incidents.map((item) => (item.id === editingId ? { id: editingId, ...cleaned } : item)));
      setEditingId(null);
    } else {
      const id = `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      onChange([...incidents, { id, ...cleaned }]);
    }
    setDraft(EMPTY_DRAFT);
  };

  const startEdit = (inc: Incident) => {
    setEditingId(inc.id);
    setDraft({
      date: inc.date,
      datePrecision: inc.datePrecision,
      place: inc.place,
      actor: inc.actor,
      facts: inc.facts,
      policeResponse: inc.policeResponse,
      evidenceNote: inc.evidenceNote
    });
  };

  const handleDelete = (id: string) => {
    onChange(incidents.filter((item) => item.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setDraft(EMPTY_DRAFT);
    }
  };

  return (
    <div className="case-step-stack">
      <div className="case-step-card">
        <div className="incidents-head-row">
          <div>
            <h2 className="case-step-title">{t(lang, 'case.incidents.title')}</h2>
            <p className="case-step-hint">{t(lang, 'case.incidents.hint')}</p>
          </div>
          {incidents.length >= 2 && (
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={() => onChange(sortIncidentsChronologically(incidents))}
            >
              <IconSort size={15} />
              <span>{t(lang, 'case.incidents.sortBtn')}</span>
            </button>
          )}
        </div>

        <form className="case-form-grid" onSubmit={handleSubmit}>
          <div className="case-form-row">
            <label>
              {t(lang, 'case.incidents.date')} *
              <input
                value={draft.date}
                onChange={(e) => patch('date', e.target.value)}
                placeholder="2025-10-14"
              />
            </label>
            <div className="precision-toggle">
              <button
                type="button"
                className={draft.datePrecision === 'exact' ? 'active' : ''}
                onClick={() => patch('datePrecision', 'exact')}
              >
                {t(lang, 'case.incidents.precisionExact')}
              </button>
              <button
                type="button"
                className={draft.datePrecision === 'approx' ? 'active' : ''}
                onClick={() => patch('datePrecision', 'approx')}
              >
                {t(lang, 'case.incidents.precisionApprox')}
              </button>
            </div>
          </div>

          <div className="case-form-row">
            <label>
              {t(lang, 'case.incidents.place')}
              <input value={draft.place} onChange={(e) => patch('place', e.target.value)} />
            </label>
            <label>
              {t(lang, 'case.incidents.actor')}
              <input value={draft.actor} onChange={(e) => patch('actor', e.target.value)} />
            </label>
          </div>

          <label>
            {t(lang, 'case.incidents.facts')} *
            <textarea
              rows={3}
              required
              value={draft.facts}
              onChange={(e) => patch('facts', e.target.value)}
              placeholder={t(lang, 'case.incidents.factsPh')}
            />
          </label>

          <label>
            {t(lang, 'case.incidents.police')}
            <textarea
              rows={2}
              value={draft.policeResponse}
              onChange={(e) => patch('policeResponse', e.target.value)}
              placeholder={t(lang, 'case.incidents.policePh')}
            />
          </label>

          <label>
            {t(lang, 'case.incidents.evidence')}
            <input
              value={draft.evidenceNote}
              onChange={(e) => patch('evidenceNote', e.target.value)}
              placeholder={t(lang, 'case.incidents.evidencePh')}
            />
          </label>

          <div className="vault-btn-row">
            <button type="submit" className="btn-primary btn-full">
              <IconPlus size={16} />
              <span>{t(lang, editingId ? 'case.incidents.updateBtn' : 'case.incidents.addBtn')}</span>
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { setEditingId(null); setDraft(EMPTY_DRAFT); }}
              >
                {t(lang, 'case.vault.cancelBtn')}
              </button>
            )}
          </div>
        </form>
      </div>

      <IncidentCardList lang={lang} incidents={incidents} onEdit={startEdit} onDelete={handleDelete} />
    </div>
  );
}
