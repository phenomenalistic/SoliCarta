import { t } from '../../engine/content';
import type { SearchHit } from '../../engine/search';
import type { Lang } from '../../engine/schema';
import {
  IconBridge,
  IconChevronRight,
  IconClose,
  IconSearch,
  ScenarioIcon
} from '../../ui/Icons';

interface Props {
  lang: Lang;
  query: string;
  results: SearchHit[];
  onQueryChange: (next: string) => void;
  onSelectHit: (hit: SearchHit) => void;
  onOpenBridge: () => void;
}

export function EmergencySearchBar({
  lang,
  query,
  onQueryChange
}: Pick<Props, 'lang' | 'query' | 'onQueryChange'>) {
  return (
    <div className="home-search-wrap" role="search">
      <IconSearch size={18} className="home-search-icon" />
      <input
        type="search"
        className="home-search-input"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder={t(lang, 'home.searchPlaceholder')}
        aria-label={t(lang, 'home.searchLabel')}
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
      />
      {query.length > 0 && (
        <button
          type="button"
          className="home-search-clear"
          aria-label={t(lang, 'home.searchClear')}
          onClick={() => onQueryChange('')}
        >
          <IconClose size={16} />
        </button>
      )}
    </div>
  );
}

export function EmergencySearchResults({
  lang,
  results,
  onSelectHit,
  onOpenBridge
}: Pick<Props, 'lang' | 'results' | 'onSelectHit' | 'onOpenBridge'>) {
  return (
    <div className="scenario-grid" aria-label={t(lang, 'home.searchResultsLabel')}>
      {results.length === 0 ? (
        <p className="home-search-empty" role="status">
          {t(lang, 'home.searchEmpty')}
        </p>
      ) : (
        results.map((hit) => (
          <button
            key={hit.id}
            type="button"
            className="scenario-card"
            onClick={() => onSelectHit(hit)}
          >
            <span className={`scenario-badge badge-${hit.scenario.icon}`}>
              <ScenarioIcon id={hit.scenario.icon} size={22} />
            </span>
            <div className="scenario-text">
              <strong>{hit.title}</strong>
              <span>{hit.subtitle}</span>
            </div>
            <IconChevronRight size={20} className="scenario-chevron" />
          </button>
        ))
      )}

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
  );
}
