import type { ReactNode } from 'react';
import { t } from '../engine/content';
import type { Lang } from '../engine/schema';
import type { OfflineState } from '../pwa/offline';

function CachingDot() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true" className="status-dot-svg">
      <circle cx="5" cy="5" r="3.75" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 2.2" />
    </svg>
  );
}

export function OfflineBadge({ lang, state }: { lang: Lang; state: OfflineState }) {
  const config: Record<OfflineState, { key: string; cls: string; indicator: ReactNode }> = {
    'ready-online': {
      key: 'pwa.offline.readyOnline',
      cls: 'status-indicator status-ready',
      indicator: <span className="status-dot status-dot-sage" aria-hidden="true" />
    },
    'ready-offline': {
      key: 'pwa.offline.readyOffline',
      cls: 'status-indicator status-offline',
      indicator: <span className="status-dot status-dot-muted" aria-hidden="true" />
    },
    caching: {
      key: 'pwa.offline.caching',
      cls: 'status-indicator status-caching',
      indicator: <CachingDot />
    },
    unavailable: {
      key: 'pwa.offline.unavailable',
      cls: 'status-indicator status-warn',
      indicator: <span className="status-dot status-dot-hollow" aria-hidden="true" />
    }
  };

  const item = config[state];
  return (
    <span className={item.cls} role="status" aria-live="polite">
      {item.indicator}
      <span>{t(lang, item.key)}</span>
    </span>
  );
}

export function UpdateBanner({
  lang,
  visible,
  onApply
}: {
  lang: Lang;
  visible: boolean;
  onApply: () => void;
}) {
  if (!visible) return null;

  return (
    <aside className="banner banner-update no-print" role="status" aria-live="polite">
      <div className="banner-inner banner-update-row">
        <span className="banner-update-text">{t(lang, 'pwa.update.message')}</span>
        <button type="button" className="btn-banner-update" onClick={onApply}>
          {t(lang, 'pwa.update.action')}
        </button>
      </div>
    </aside>
  );
}
