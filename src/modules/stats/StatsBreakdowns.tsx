import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconGlobe } from '../../ui/Icons';
import { getScenarioTitleKey, safePct, type PublicStats } from './types';

interface Props {
  lang: Lang;
  byScenario: PublicStats['by_scenario'];
  byLang: PublicStats['by_lang'];
  daily: PublicStats['daily'];
}

const KNOWN_LANGS = new Set(['en', 'es', 'ru', 'uk', 'ar', 'fr']);

export function StatsBreakdowns({ lang, byScenario, byLang, daily }: Props) {
  const maxScenario = Math.max(1, ...byScenario.map((s) => Math.max(s.cards, s.starts)));
  const totalLangEvents = byLang.reduce((sum, item) => sum + item.total, 0);
  const recentDaily = daily.slice(-14);
  const maxDaily = Math.max(1, ...recentDaily.map((d) => Math.max(d.opens, d.cards)));

  return (
    <>
      <section className="stats-card">
        <h2 className="stats-card-title">{t(lang, 'stats.scenarios.title')}</h2>
        {byScenario.length === 0 ? (
          <p className="stats-empty-inline">{t(lang, 'stats.scenarios.empty')}</p>
        ) : (
          <div className="stats-list">
            {byScenario.map((item) => {
              const titleKey = getScenarioTitleKey(item.scenario);
              const title = titleKey ? t(lang, titleKey) : item.scenario;
              const primary = Math.max(item.cards, item.starts);
              const widthPct = Math.max(primary > 0 ? 4 : 0, Math.round((primary / maxScenario) * 100));
              const helpedPct = item.feedback_total > 0 ? safePct(item.helped, item.feedback_total) : null;
              return (
                <div key={item.scenario} className="stats-bar-row">
                  <div className="stats-bar-head">
                    <span className="stats-bar-label">{title}</span>
                    {helpedPct !== null && (
                      <span className="stats-helped-pill">
                        {helpedPct}% {t(lang, 'stats.scenarios.helped')}
                      </span>
                    )}
                  </div>
                  <div className="stats-track" aria-hidden="true">
                    <div className="stats-fill stats-fill-teal" style={{ inlineSize: `${widthPct}%` }} />
                  </div>
                  <div className="stats-sub-metrics">
                    <span>
                      {item.starts.toLocaleString(lang)} {t(lang, 'stats.scenarios.starts')}
                    </span>
                    <span>
                      {item.cards.toLocaleString(lang)} {t(lang, 'stats.scenarios.cards')}
                    </span>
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
                    <span className="stats-bar-nums">
                      <strong>{share}%</strong>
                    </span>
                  </div>
                  <div className="stats-track" aria-hidden="true">
                    <div className="stats-fill stats-fill-navy" style={{ inlineSize: `${Math.max(4, share)}%` }} />
                  </div>
                  <div className="stats-sub-metrics">
                    <span>
                      {item.opens.toLocaleString(lang)} {t(lang, 'stats.langs.opens')}
                    </span>
                    <span>
                      {item.cards.toLocaleString(lang)} {t(lang, 'stats.langs.cards')}
                    </span>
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
              <span>
                <i className="stats-dot stats-dot-opens" />
                {t(lang, 'stats.daily.legendOpens')}
              </span>
              <span>
                <i className="stats-dot stats-dot-cards" />
                {t(lang, 'stats.daily.legendCards')}
              </span>
            </div>
          </div>

          <div className="stats-daily-chart" role="list">
            {recentDaily.map((d) => {
              const openH = Math.max(d.opens > 0 ? 6 : 0, Math.round((d.opens / maxDaily) * 100));
              const cardH = Math.max(d.cards > 0 ? 6 : 0, Math.round((d.cards / maxDaily) * 100));
              return (
                <div
                  key={d.day}
                  className="stats-daily-col"
                  role="listitem"
                  title={`${d.day}: ${d.opens} / ${d.cards}`}
                >
                  <div className="stats-daily-bars" aria-hidden="true">
                    <span className="stats-col-bar stats-col-opens" style={{ blockSize: `${openH}%` }} />
                    <span className="stats-col-bar stats-col-cards" style={{ blockSize: `${cardH}%` }} />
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
