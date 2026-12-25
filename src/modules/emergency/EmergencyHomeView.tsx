import { useMemo, useState } from 'react';
import { SCENARIOS, t } from '../../engine/content';
import { searchEmergencyScenarios, type SearchHit } from '../../engine/search';
import type { Lang, Scenario } from '../../engine/schema';
import type { OfflineState } from '../../pwa/offline';
import {
  IconBarChart,
  IconBridge,
  IconChevronRight,
  IconInfo,
  IconPhone,
  ScenarioIcon
} from '../../ui/Icons';
import { OfflineBadge } from '../../ui/StatusBanners';
import { EmergencySearchBar, EmergencySearchResults } from './EmergencySearch';

const SECONDARY_LINES = [
  { num: '061', labelKey: 'hotline.061' },
  { num: '016', labelKey: 'hotline.016' },
  { num: '028', labelKey: 'hotline.028' }
] as const;

interface Props {
  lang: Lang;
  offlineState: OfflineState;
  onSelectScenario: (scenario: Scenario) => void;
  onSelectSearchHit: (hit: SearchHit) => void;
  onOpenBridge: () => void;
  onOpenStats: () => void;
  onOpenAbout: () => void;
}

export function EmergencyHomeView({
  lang,
  offlineState,
  onSelectScenario,
  onSelectSearchHit,
  onOpenBridge,
  onOpenStats,
  onOpenAbout
}: Props) {
  const [query, setQuery] = useState('');
  const isSearching = query.trim().length > 0;
  const searchResults = useMemo(
    () => (isSearching ? searchEmergencyScenarios(query, lang) : []),
    [isSearching, query, lang]
  );

  return (
    <section className="home-view">
      <div className="home-status-row">
        <OfflineBadge lang={lang} state={offlineState} />
      </div>

      <h1 className="page-title">{t(lang, 'home.title')}</h1>
      <p className="subtitle">{t(lang, 'home.subtitle')}</p>

      <EmergencySearchBar lang={lang} query={query} onQueryChange={setQuery} />

      {isSearching ? (
        <EmergencySearchResults
          lang={lang}
          results={searchResults}
          onSelectHit={onSelectSearchHit}
          onOpenBridge={onOpenBridge}
        />
      ) : (
        <div className="scenario-grid">
          {SCENARIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="scenario-card"
              onClick={() => onSelectScenario(item)}
            >
              <span className={`scenario-badge badge-${item.icon}`}>
                <ScenarioIcon id={item.icon} size={22} />
              </span>
              <div className="scenario-text">
                <strong>{t(lang, item.titleKey)}</strong>
                <span>{t(lang, item.subtitleKey)}</span>
              </div>
              <IconChevronRight size={20} className="scenario-chevron" />
            </button>
          ))}

          <button
            type="button"
            className="scenario-card scenario-card-bridge"
            onClick={onOpenBridge}
          >
            <span className="scenario-badge badge-other">
              <IconBridge size={22} />
            </span>
            <div className="scenario-text">
              <strong>{t(lang, 'home.bridgeTitle')}</strong>
              <span>{t(lang, 'home.bridgeSubtitle')}</span>
            </div>
            <IconChevronRight size={20} className="scenario-chevron" />
          </button>
        </div>
      )}

      <a className="btn-call-112" href="tel:112">
        <IconPhone size={20} />
        <span>{t(lang, 'home.call112')}</span>
      </a>

      <div className="home-hotlines" aria-label={t(lang, 'home.hotlinesMore')}>
        {SECONDARY_LINES.map((line) => (
          <a key={line.num} href={`tel:${line.num}`} className="home-hotline-pill">
            <strong>{line.num}</strong>
            <span>{t(lang, line.labelKey)}</span>
          </a>
        ))}
      </div>

      <p className="disclaimer">{t(lang, 'card.disclaimer')}</p>

      <div className="home-footer-links">
        <button type="button" className="home-stats-link" onClick={onOpenAbout}>
          <IconInfo size={15} />
          <span>{t(lang, 'nav.about')}</span>
        </button>
        <a
          href="/stats"
          className="home-stats-link"
          onClick={(e) => {
            e.preventDefault();
            onOpenStats();
          }}
        >
          <IconBarChart size={15} />
          <span>{t(lang, 'nav.openStats')}</span>
        </a>
      </div>
    </section>
  );
}
