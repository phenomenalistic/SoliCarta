import { useEffect, useState, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconKey, IconLock } from '../../ui/Icons';
import { getExportFormatKey, getStepTitleKey, type DetailedStats, type StatsWindow } from './types';

interface Props {
  lang: Lang;
  win: StatsWindow;
}

export function StatsDetailPanel({ lang, win }: Props) {
  const [open, setOpen] = useState(false);
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [detail, setDetail] = useState<DetailedStats | null>(null);

  useEffect(() => {
    setDetail(null);
  }, [win]);

  const handleLoad = async (e: FormEvent) => {
    e.preventDefault();
    const token = secret.trim();
    if (!token) return;
    setBusy(true);
    setErrorKey(null);
    try {
      const res = await fetch(`/api/stats/detail?window=${win}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      });
      if (res.status === 401) {
        setErrorKey('stats.detail.errUnauth');
        setDetail(null);
      } else if (res.status === 503) {
        setErrorKey('stats.detail.errUnconfigured');
        setDetail(null);
      } else if (!res.ok) {
        setErrorKey('stats.detail.errGeneric');
        setDetail(null);
      } else {
        setDetail((await res.json()) as DetailedStats);
      }
    } catch {
      setErrorKey('stats.detail.errGeneric');
    } finally {
      setBusy(false);
    }
  };

  const lockPanel = () => {
    setSecret('');
    setDetail(null);
    setErrorKey(null);
  };

  return (
    <section className="stats-card stats-detail-card">
      <button
        type="button"
        className="stats-detail-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="stats-detail-toggle-title">
          <IconLock size={16} />
          <span>{t(lang, 'stats.detail.toggle')}</span>
        </span>
        <span className="stats-muted-meta">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="stats-detail-body">
          <p className="stats-detail-hint">{t(lang, 'stats.detail.hint')}</p>

          <form className="stats-secret-form" onSubmit={handleLoad}>
            <input
              type="password"
              autoComplete="off"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder={t(lang, 'stats.detail.placeholder')}
              aria-label={t(lang, 'stats.detail.placeholder')}
            />
            <button type="submit" className="btn-primary stats-secret-btn" disabled={busy || !secret.trim()}>
              <IconKey size={15} />
              <span>{busy ? t(lang, 'stats.detail.loading') : t(lang, 'stats.detail.loadBtn')}</span>
            </button>
            {detail && (
              <button type="button" className="btn-secondary stats-secret-btn" onClick={lockPanel}>
                {t(lang, 'stats.detail.clearBtn')}
              </button>
            )}
          </form>

          {errorKey && <p className="vault-error">{t(lang, errorKey)}</p>}

          {detail && (
            <div className="stats-detail-results">
              <div className="stats-detail-summary">
                <div>
                  <span className="stats-muted-meta">{t(lang, 'stats.detail.totalRows')}</span>
                  <strong>{detail.totals.total_rows.toLocaleString(lang)}</strong>
                </div>
                {detail.totals.first_ts && detail.totals.last_ts && (
                  <div>
                    <span className="stats-muted-meta">{t(lang, 'stats.detail.range')}</span>
                    <strong dir="ltr">
                      {detail.totals.first_ts.slice(0, 10)} → {detail.totals.last_ts.slice(0, 10)}
                    </strong>
                  </div>
                )}
              </div>

              <div className="stats-detail-group">
                <h3>{t(lang, 'stats.detail.exportsByFormat')}</h3>
                {detail.exports_by_format.length === 0 ? (
                  <p className="stats-empty-inline">{t(lang, 'stats.detail.noRows')}</p>
                ) : (
                  <ul className="stats-kv-list">
                    {detail.exports_by_format.map((row) => {
                      const fmtKey = getExportFormatKey(row.format);
                      return (
                        <li key={row.format}>
                          <span>{fmtKey ? t(lang, fmtKey) : row.format}</span>
                          <strong>{row.count.toLocaleString(lang)}</strong>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="stats-detail-group">
                <h3>{t(lang, 'stats.detail.steps')}</h3>
                {detail.steps.length === 0 ? (
                  <p className="stats-empty-inline">{t(lang, 'stats.detail.noRows')}</p>
                ) : (
                  <ul className="stats-kv-list">
                    {detail.steps.map((row) => {
                      const stepKey = getStepTitleKey(row.step_id);
                      return (
                        <li key={row.step_id}>
                          <span>{stepKey ? t(lang, stepKey) : row.step_id}</span>
                          <strong>{row.count.toLocaleString(lang)}</strong>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {detail.versions.length > 0 && (
                <div className="stats-detail-group">
                  <h3>{t(lang, 'stats.detail.versions')}</h3>
                  <div className="stats-version-pills">
                    {detail.versions.map((v) => (
                      <span key={v.app_version} className="stats-version-pill">
                        v{v.app_version} · {v.count.toLocaleString(lang)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
