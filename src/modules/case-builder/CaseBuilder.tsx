import { useEffect, useState, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { trackEvent } from '../../telemetry/beacon';
import { IconEyeOff, IconFileText, IconLock } from '../../ui/Icons';

interface Episode {
  id: string;
  date: string;
  place: string;
  actor: string;
  facts: string;
  evidence: string;
}

const STORAGE_KEY = 'solicarta_case_episodes_v1';

interface Props {
  lang: Lang;
  hidden: boolean;
  onQuickHide: () => void;
  onReveal: () => void;
}

export function CaseBuilder({ lang, hidden, onQuickHide, onReveal }: Props) {
  const [episodes, setEpisodes] = useState<Episode[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Episode[]) : [];
    } catch {
      return [];
    }
  });
  const [date, setDate] = useState('');
  const [place, setPlace] = useState('');
  const [actor, setActor] = useState('');
  const [facts, setFacts] = useState('');
  const [evidence, setEvidence] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(episodes));
    } catch {
      // ignore storage quota
    }
  }, [episodes]);

  const handleHide = () => {
    setDate('');
    setPlace('');
    setActor('');
    setFacts('');
    setEvidence('');
    onQuickHide();
  };

  if (hidden) {
    return (
      <section className="case-locked">
        <span className="case-locked-icon">
          <IconLock size={28} />
        </span>
        <h1 className="page-title">{t(lang, 'case.hiddenTitle')}</h1>
        <p className="subtitle">{t(lang, 'case.hiddenBody')}</p>
        <button type="button" className="btn-primary" onClick={onReveal}>
          {t(lang, 'case.revealBtn')}
        </button>
      </section>
    );
  }

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!facts.trim()) return;
    setEpisodes((prev) => [
      ...prev,
      { id: String(Date.now()), date, place, actor, facts: facts.trim(), evidence: evidence.trim() }
    ]);
    setDate('');
    setPlace('');
    setActor('');
    setFacts('');
    setEvidence('');
  };

  const handlePrint = () => {
    trackEvent({ event: 'case_export', module: 'case', lang });
    window.print();
  };

  const handleWipe = () => {
    setEpisodes([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <section className="case-view">
      <div className="print-only-header">
        <strong>{t(lang, 'brand.tagline')}</strong> — solicarta.org
      </div>
      <div className="case-top no-print">
        <span className="privacy-note">
          <IconLock size={15} />
          <span>{t(lang, 'case.privacyBadge')}</span>
        </span>
        <button type="button" className="btn-hide" onClick={handleHide}>
          <IconEyeOff size={16} />
          <span>{t(lang, 'case.quickHide')}</span>
        </button>
      </div>
      <h1 className="page-title">{t(lang, 'case.title')}</h1>
      <p className="subtitle no-print">{t(lang, 'case.subtitle')}</p>

      <form className="case-form no-print" onSubmit={handleAdd}>
        <label>
          {t(lang, 'case.field.date')}
          <input value={date} onChange={(e) => setDate(e.target.value)} placeholder="2025-11" />
        </label>
        <label>
          {t(lang, 'case.field.place')}
          <input value={place} onChange={(e) => setPlace(e.target.value)} />
        </label>
        <label>
          {t(lang, 'case.field.actor')}
          <input value={actor} onChange={(e) => setActor(e.target.value)} />
        </label>
        <label>
          {t(lang, 'case.field.facts')}
          <textarea rows={3} required value={facts} onChange={(e) => setFacts(e.target.value)} />
        </label>
        <label>
          {t(lang, 'case.field.evidence')}
          <input value={evidence} onChange={(e) => setEvidence(e.target.value)} />
        </label>
        <button className="btn-primary" type="submit">{t(lang, 'case.addBtn')}</button>
      </form>

      <div className="case-actions no-print">
        <button type="button" className="btn-secondary" onClick={handlePrint} disabled={episodes.length === 0}>
          <IconFileText size={16} />
          <span>{t(lang, 'case.exportBtn')}</span>
        </button>
        {episodes.length > 0 && (
          <button type="button" className="btn-danger" onClick={handleWipe}>
            {t(lang, 'case.wipeBtn')}
          </button>
        )}
      </div>

      <div className="episodes-list">
        {episodes.length === 0 ? (
          <p className="empty-msg">{t(lang, 'case.empty')}</p>
        ) : (
          episodes.map((ep, idx) => (
            <article key={ep.id} className="episode-card">
              <div className="episode-meta">#{idx + 1} · {ep.date || '—'} · {ep.place || '—'}</div>
              {ep.actor && <p><strong>{t(lang, 'case.field.actor')}:</strong> {ep.actor}</p>}
              <p><strong>{t(lang, 'case.field.facts')}:</strong> {ep.facts}</p>
              {ep.evidence && <p><strong>{t(lang, 'case.field.evidence')}:</strong> {ep.evidence}</p>}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
