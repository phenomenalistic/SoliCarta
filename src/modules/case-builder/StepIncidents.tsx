import { useState, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconInfo, IconSort } from '../../ui/Icons';
import { sortIncidentsChronologically } from './gapChecker';
import { IncidentCardList } from './IncidentCardList';
import { IncidentForm, type IncidentDraft } from './IncidentForm';
import type { Incident } from './schema';

interface Props {
  lang: Lang;
  incidents: Incident[];
  onChange: (next: Incident[]) => void;
}

const EMPTY_DRAFT: IncidentDraft = {
  date: '',
  datePrecision: 'approx',
  place: '',
  actor: '',
  facts: '',
  policeResponse: '',
  evidenceNote: '',
  sourceType: 'firsthand',
  witnesses: ''
};

export function StepIncidents({ lang, incidents, onChange }: Props) {
  const [draft, setDraft] = useState<IncidentDraft>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);

  const patch = <K extends keyof IncidentDraft>(key: K, val: IncidentDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.facts.trim()) return;
    const cleaned: IncidentDraft = {
      ...draft,
      date: draft.date.trim(),
      place: draft.place.trim(),
      actor: draft.actor.trim(),
      facts: draft.facts.trim(),
      policeResponse: draft.policeResponse.trim(),
      evidenceNote: draft.evidenceNote.trim(),
      witnesses: draft.witnesses.trim()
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
      evidenceNote: inc.evidenceNote,
      sourceType: inc.sourceType,
      witnesses: inc.witnesses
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
      <div className="case-step-section">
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

        <p className="case-calm-tip">
          <IconInfo size={15} />
          <span>{t(lang, 'case.incidents.calmTip')}</span>
        </p>

        <IncidentForm
          lang={lang}
          draft={draft}
          editing={Boolean(editingId)}
          onPatch={patch}
          onSubmit={handleSubmit}
          onCancelEdit={() => { setEditingId(null); setDraft(EMPTY_DRAFT); }}
        />
      </div>

      <IncidentCardList lang={lang} incidents={incidents} onEdit={startEdit} onDelete={handleDelete} />
    </div>
  );
}
