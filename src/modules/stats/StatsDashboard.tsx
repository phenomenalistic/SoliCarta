import { useCallback, useEffect, useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import '../../styles/stats.css';
import { IconArrowLeft, IconBarChart, IconInfo, IconRefresh, IconShieldCheck } from '../../ui/Icons';
import { StatsBreakdowns } from './StatsBreakdowns';
import { StatsDetailPanel } from './StatsDetailPanel';
import { StatsFunnelCard } from './StatsFunnelCard';
import { formatSnapshotTime, type PublicStats, type StatsWindow } from './types';

interface Props {
  lang: Lang;
  onBackToApp: () => void;
}

const WINDOWS: StatsWindow[] = ['7d', '30d', 'all'];

export default function StatsDashboard({ lang, onBackToApp }: Props) {
  const [win, setWin] = useState<StatsWindow>('30d');
  const [data, setData] = useState<PublicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadStats = useCallback(async (selected: StatsWindow) => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/api/stats?window=${selected}`);
      if (!res.ok) throw new Error('stats_fetch_failed');
      setData((await res.json()) as PublicStats);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats(win);
  }, [win, loadStats]);

  const totalActivity = data
    ? data.funnel.app_open +
      data.funnel.case_start +
      data.funnel.step_view +
      data.funnel.case_export +
      data.funnel.feedback
    : 0;

  const helpedPct = data?.feedback.helped_pct ?? null;
  const helpedTone =
    helpedPct === null ? '' : helpedPct >= 70 ? 'kpi-good' : helpedPct >= 40 ? 'kpi-mid' : 'kpi-low';

  return (
    <section className="stats-view">
      <div className="stats-top-row">
        <button type="button" className="btn-back" onClick={onBackToApp}>
          <IconArrowLeft size={18} />
          <span>{t(lang, 'stats.backToApp')}</span>
        </button>
        <button
          type="button"
          className="stats-refresh-btn"
          disabled={loading}
          onClick={() => void loadStats(win)}
        >
          <IconRefresh size={15} />
          <span>{t(lang, 'stats.refresh')}</span>
        </button>
      </div>

      <div className="stats-hero-head">
        <span className="stats-hero-badge" aria-hidden="true">
          <IconBarChart size={22} />
        </span>
        <div>
          <h1 className="page-title">{t(lang, 'stats.title')}</h1>
          <p className="stats-subtitle">{t(lang, 'stats.subtitle')}</p>
        </div>
      </div>

      <div className="stats-window-tabs" role="tablist" aria-label={t(lang, 'stats.title')}>
        {WINDOWS.map((w) => (
          <button
            key={w}
            type="button"
            role="tab"
            aria-selected={win === w}
            className={win === w ? 'active' : ''}
            onClick={() => setWin(w)}
          >
            {t(lang, `stats.window.${w}`)}
          </button>
        ))}
      </div>

      {loading && !data && (
        <div className="stats-card stats-state-box" role="status">
          <p>{t(lang, 'stats.loading')}</p>
        </div>
      )}

      {error && (
        <div className="stats-card stats-state-box" role="alert">
          <strong>{t(lang, 'stats.errorTitle')}</strong>
          <p>{t(lang, 'stats.errorHint')}</p>
          <button type="button" className="btn-primary" onClick={() => void loadStats(win)}>
            {t(lang, 'stats.retry')}
          </button>
        </div>
      )}

      {!error && data && (
        <>
          {data.status === 'no_db_bound' && (
            <div className="stats-notice-banner" role="status">
              <IconInfo size={18} />
              <div>
                <strong>{t(lang, 'stats.noDbTitle')}</strong>
                <p>{t(lang, 'stats.noDbBody')}</p>
              </div>
            </div>
          )}

          <div className="stats-kpi-grid">
            <div className="stats-kpi-card">
              <span className="stats-kpi-label">{t(lang, 'stats.kpi.opens')}</span>
              <strong className="stats-kpi-val">{data.funnel.app_open.toLocaleString(lang)}</strong>
            </div>
            <div className="stats-kpi-card">
              <span className="stats-kpi-label">{t(lang, 'stats.kpi.starts')}</span>
              <strong className="stats-kpi-val">{data.funnel.case_start.toLocaleString(lang)}</strong>
            </div>
            <div className="stats-kpi-card">
              <span className="stats-kpi-label">{t(lang, 'stats.kpi.exports')}</span>
              <strong className="stats-kpi-val">{data.funnel.case_export.toLocaleString(lang)}</strong>
            </div>
            <div className={`stats-kpi-card ${helpedTone}`.trim()}>
              <span className="stats-kpi-label">{t(lang, 'stats.kpi.helped')}</span>
              <strong className="stats-kpi-val">{helpedPct !== null ? `${helpedPct}%` : '—'}</strong>
              <span className="stats-kpi-sub">
                {helpedPct !== null ? t(lang, 'stats.kpi.helpedSub') : t(lang, 'stats.kpi.noFeedback')}
              </span>
            </div>
          </div>

          {data.status === 'ok' && totalActivity === 0 && (
            <div className="stats-card stats-state-box">
              <strong>{t(lang, 'stats.emptyTitle')}</strong>
              <p>{t(lang, 'stats.emptyBody')}</p>
            </div>
          )}

          <StatsFunnelCard lang={lang} funnel={data.funnel} feedback={data.feedback} />
          <StatsBreakdowns
            lang={lang}
            byStep={data.by_step}
            byExport={data.by_export}
            byLang={data.by_lang}
            daily={data.daily}
          />
          <StatsDetailPanel lang={lang} win={win} />

          <footer className="stats-meta-footer">
            <span className="stats-meta-badge">
              <IconShieldCheck size={14} />
              <span>{t(lang, 'stats.meta.cacheNote')}</span>
            </span>
            <span className="stats-meta-time">
              {t(lang, 'stats.meta.updated')}: {formatSnapshotTime(data.generated_at, lang)}
            </span>
          </footer>
        </>
      )}
    </section>
  );
}
