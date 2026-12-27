import type { ReactNode } from 'react';
import { t } from '../engine/content';
import type { Lang } from '../engine/schema';
import type { OfflineState } from '../pwa/offline';
import { IconShieldAlert, IconShieldCheck } from './Icons';

function CachingDot() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="status-dot-svg">
      <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 2.5" />
    </svg>
  );
}

export function OfflineBadge({ lang, state }: { lang: Lang; state: OfflineState }) {
  const config: Record<OfflineState, { key: string; cls: string; indicator: ReactNode }> = {
    'ready-online': {
      key: 'pwa.offline.readyOnline',
      cls: 'status-indicator status-ready',
      indicator: <IconShieldCheck size={17} />
    },
    'ready-offline': {
      key: 'pwa.offline.readyOffline',
      cls: 'status-indicator status-offline',
      indicator: <IconShieldCheck size={17} />
    },
    caching: {
      key: 'pwa.offline.caching',
      cls: 'status-indicator status-caching',
      indicator: <CachingDot />
    },
    unavailable: {
      key: 'pwa.offline.unavailable',
      cls: 'status-indicator status-warn',
      indicator: <IconShieldAlert size={17} />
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
