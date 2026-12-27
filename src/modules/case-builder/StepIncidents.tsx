import { useState, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconSort } from '../../ui/Icons';
import { EditorialSection } from './EditorialSection';
import { sortIncidentsChronologically } from './gapChecker';
import { IncidentCardList } from './IncidentCardList';
import { IncidentForm } from './IncidentForm';
import { createEmptyIncidentDraft, type Incident, type IncidentDraft } from './schema';

interface Props {
  lang: Lang;
  incidents: Incident[];
  savedDraft?: IncidentDraft;
  onChange: (next: Incident[], nextDraft?: IncidentDraft) => void;
  onDraftChange: (nextDraft: IncidentDraft | undefined) => void;
  onGoToEvidence: () => void;
}

const EMPTY_DRAFT: IncidentDraft = createEmptyIncidentDraft();

function isDraftEmpty(draft: IncidentDraft): boolean {
  return (
    !draft.date &&
    !draft.place &&
    !draft.actor &&
    !draft.facts &&
    !draft.policeResponse &&
    !draft.evidenceNote &&
    !draft.witnesses &&
    draft.datePrecision === 'approx' &&
    draft.sourceType === 'firsthand'
  );
}

export function StepIncidents({
  lang,
  incidents,
  savedDraft,
  onChange,
  onDraftChange,
  onGoToEvidence
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<IncidentDraft>(EMPTY_DRAFT);
  const activeDraft = editingId ? editDraft : (savedDraft ?? EMPTY_DRAFT);

  const patch = <K extends keyof IncidentDraft>(key: K, val: IncidentDraft[K]) => {
    const next = { ...activeDraft, [key]: val };
    if (editingId) {
      setEditDraft(next);
    } else {
      onDraftChange(isDraftEmpty(next) ? undefined : next);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeDraft.facts.trim()) return;
    const cleaned: IncidentDraft = {
      ...activeDraft,
      date: activeDraft.date.trim(),
      place: activeDraft.place.trim(),
      actor: activeDraft.actor.trim(),
      facts: activeDraft.facts.trim(),
      policeResponse: activeDraft.policeResponse.trim(),
      evidenceNote: activeDraft.evidenceNote.trim(),
      witnesses: activeDraft.witnesses.trim()
    };
    if (editingId) {
      onChange(
        incidents.map((item) => (item.id === editingId ? { id: editingId, ...cleaned } : item)),
        savedDraft
      );
      setEditingId(null);
      setEditDraft(EMPTY_DRAFT);
    } else {
      const id = `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      onChange([...incidents, { id, ...cleaned }], undefined);
    }
  };

  const startEdit = (inc: Incident) => {
    setEditingId(inc.id);
    setEditDraft({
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
    onChange(incidents.filter((item) => item.id !== id), savedDraft);
    if (editingId === id) {
      setEditingId(null);
      setEditDraft(EMPTY_DRAFT);
    }
  };

  const countDisplay = String(incidents.length).padStart(2, '0');

  return (
    <div>
      <header className="ed-step-header">
        <h1 className="ed-step-title">{t(lang, 'case.incidents.title')}</h1>
        <p className="ed-step-sub">{t(lang, 'case.incidents.hint')}</p>
      </header>

      <EditorialSection id="field-incident-form" title={t(lang, 'case.incidents.secNew')} first>
        <div className="editorial-note">{t(lang, 'case.incidents.calmTip')}</div>

        <IncidentForm
          lang={lang}
          draft={activeDraft}
          editing={Boolean(editingId)}
          onPatch={patch}
          onSubmit={handleSubmit}
          onCancelEdit={() => { setEditingId(null); setEditDraft(EMPTY_DRAFT); }}
          onGoToEvidence={onGoToEvidence}
        />
      </EditorialSection>

      <EditorialSection
        id="field-incident-list"
        title={t(lang, 'case.incidents.secTimeline')}
        badge={<span className="metric-stipple">{countDisplay}</span>}
        action={
          incidents.length >= 2 ? (
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={() => onChange(sortIncidentsChronologically(incidents), savedDraft)}
            >
              <IconSort size={15} />
              <span>{t(lang, 'case.incidents.sortBtn')}</span>
            </button>
          ) : undefined
        }
      >
        <IncidentCardList
          lang={lang}
          incidents={incidents}
          onEdit={startEdit}
          onDelete={handleDelete}
        />
      </EditorialSection>
    </div>
  );
}
