import type { ReactNode } from 'react';
import { t } from '../engine/content';
import type { Lang } from '../engine/schema';
import type { OfflineState } from '../pwa/offline';
import { IconAlert, IconCheckCircle, IconRefresh, IconWifiOff } from './Icons';

export function OfflineBadge({ lang, state }: { lang: Lang; state: OfflineState }) {
  const config: Record<OfflineState, { key: string; cls: string; icon: ReactNode }> = {
    'ready-online': {
      key: 'pwa.offline.readyOnline',
      cls: 'status-pill status-ready',
      icon: <IconCheckCircle size={15} />
    },
    'ready-offline': {
      key: 'pwa.offline.readyOffline',
      cls: 'status-pill status-offline',
      icon: <IconWifiOff size={15} />
    },
    caching: {
      key: 'pwa.offline.caching',
      cls: 'status-pill status-caching',
      icon: <IconRefresh size={15} />
    },
    unavailable: {
      key: 'pwa.offline.unavailable',
      cls: 'status-pill status-warn',
      icon: <IconAlert size={15} />
    }
  };

  const item = config[state];
  return (
    <div className={item.cls} role="status" aria-live="polite">
      {item.icon}
      <span>{t(lang, item.key)}</span>
    </div>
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
      <div className="banner-update-row">
        <span className="banner-update-text">
          <IconRefresh size={17} />
          <span>{t(lang, 'pwa.update.message')}</span>
        </span>
        <button type="button" className="btn-banner-update" onClick={onApply}>
          {t(lang, 'pwa.update.action')}
        </button>
      </div>
    </aside>
  );
}
