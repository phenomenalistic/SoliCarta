import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconGlobe } from '../../ui/Icons';
import { getExportFormatKey, getStepTitleKey, safePct, type PublicStats } from './types';

interface Props {
  lang: Lang;
  byStep: PublicStats['by_step'];
  byExport: PublicStats['by_export'];
  byLang: PublicStats['by_lang'];
  daily: PublicStats['daily'];
}

const KNOWN_LANGS = new Set(['ar', 'en', 'es', 'fr', 'ru', 'uk']);

export function StatsBreakdowns({ lang, byStep, byExport, byLang, daily }: Props) {
  const maxStep = Math.max(1, ...byStep.map((s) => s.views));
  const totalExports = byExport.reduce((sum, item) => sum + item.count, 0);
  const totalLangEvents = byLang.reduce((sum, item) => sum + item.total, 0);
  const recentDaily = daily.slice(-14);
  const maxDaily = Math.max(1, ...recentDaily.map((d) => Math.max(d.opens, d.exports)));

  return (
    <>
      <section className="stats-card">
        <h2 className="stats-card-title">{t(lang, 'stats.steps.title')}</h2>
        {byStep.length === 0 ? (
          <p className="stats-empty-inline">{t(lang, 'stats.steps.empty')}</p>
        ) : (
          <div className="stats-list">
            {byStep.map((item) => {
              const titleKey = getStepTitleKey(item.step_id);
              const label = titleKey ? t(lang, titleKey) : item.step_id;
              const widthPct = Math.max(item.views > 0 ? 4 : 0, Math.round((item.views / maxStep) * 100));
              return (
                <div key={item.step_id} className="stats-bar-row">
                  <div className="stats-bar-head">
                    <span className="stats-bar-label">{label}</span>
                    <span className="stats-bar-nums">
                      <strong>{item.views.toLocaleString(lang)}</strong>
                      <span className="stats-muted-meta">{t(lang, 'stats.steps.views')}</span>
                    </span>
                  </div>
                  <div className="stats-track" aria-hidden="true">
                    <div className="stats-fill stats-fill-teal" style={{ inlineSize: `${widthPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="stats-card">
        <h2 className="stats-card-title">{t(lang, 'stats.exports.title')}</h2>
        {byExport.length === 0 ? (
          <p className="stats-empty-inline">{t(lang, 'stats.exports.empty')}</p>
        ) : (
          <div className="stats-list">
            {byExport.map((item) => {
              const fmtKey = getExportFormatKey(item.format);
              const label = fmtKey ? t(lang, fmtKey) : item.format;
              const share = safePct(item.count, totalExports);
              return (
                <div key={item.format} className="stats-bar-row">
                  <div className="stats-bar-head">
                    <span className="stats-bar-label">{label}</span>
                    <span className="stats-bar-nums">
                      <strong>{item.count.toLocaleString(lang)}</strong>
                      <span className="stats-conv-pill">{share}%</span>
                    </span>
                  </div>
                  <div className="stats-track" aria-hidden="true">
                    <div className="stats-fill stats-fill-navy" style={{ inlineSize: `${Math.max(4, share)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="stats-card">
        <div className="stats-card-head-row">
          <h2 className="stats-card-title">
            <IconGlobe size={17} />
            <span>{t(lang, 'stats.langs.title')}</span>
          </h2>
        </div>
        {byLang.length === 0 ? (
          <p className="stats-empty-inline">{t(lang, 'stats.langs.empty')}</p>
        ) : (
          <div className="stats-list">
            {byLang.map((item) => {
              const share = safePct(item.total, totalLangEvents);
              const name = KNOWN_LANGS.has(item.lang) ? t(lang, `lang.name.${item.lang}`) : item.lang.toUpperCase();
              return (
                <div key={item.lang} className="stats-bar-row">
                  <div className="stats-bar-head">
                    <span className="stats-lang-label">
                      <span className="stats-lang-code">{item.lang.toUpperCase()}</span>
                      <span>{name}</span>
                    </span>
                    <span className="stats-bar-nums"><strong>{share}%</strong></span>
                  </div>
                  <div className="stats-track" aria-hidden="true">
                    <div className="stats-fill stats-fill-navy" style={{ inlineSize: `${Math.max(4, share)}%` }} />
                  </div>
                  <div className="stats-sub-metrics">
                    <span>{item.opens.toLocaleString(lang)} {t(lang, 'stats.langs.opens')}</span>
                    <span>{item.exports.toLocaleString(lang)} {t(lang, 'stats.langs.exports')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {recentDaily.length > 0 && (
        <section className="stats-card">
          <div className="stats-card-head-row">
            <h2 className="stats-card-title">{t(lang, 'stats.daily.title')}</h2>
            <div className="stats-daily-legend">
              <span><i className="stats-dot stats-dot-opens" />{t(lang, 'stats.daily.legendOpens')}</span>
              <span><i className="stats-dot stats-dot-exports" />{t(lang, 'stats.daily.legendExports')}</span>
            </div>
          </div>
          <div className="stats-daily-chart" role="list">
            {recentDaily.map((d) => {
              const openH = Math.max(d.opens > 0 ? 6 : 0, Math.round((d.opens / maxDaily) * 100));
              const expH = Math.max(d.exports > 0 ? 6 : 0, Math.round((d.exports / maxDaily) * 100));
              return (
                <div key={d.day} className="stats-daily-col" role="listitem" title={`${d.day}: ${d.opens} / ${d.exports}`}>
                  <div className="stats-daily-bars" aria-hidden="true">
                    <span className="stats-col-bar stats-col-opens" style={{ blockSize: `${openH}%` }} />
                    <span className="stats-col-bar stats-col-exports" style={{ blockSize: `${expH}%` }} />
                  </div>
                  <span className="stats-daily-label">{d.day.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
