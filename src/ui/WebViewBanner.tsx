import { useState } from 'react';
import { t } from '../engine/content';
import type { Lang } from '../engine/schema';
import { copyCurrentUrl, detectCurrentWebView } from '../pwa/webview';
import { IconCheck, IconClose, IconCopy, IconExternalLink } from './Icons';

interface Props {
  lang: Lang;
}

export function WebViewBanner({ lang }: Props) {
  const [info] = useState(() => detectCurrentWebView());
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!info.isWebView || dismissed) return null;

  const handleCopy = async () => {
    const ok = await copyCurrentUrl();
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <aside className="banner banner-webview no-print" role="region" aria-label={t(lang, 'pwa.webview.title')}>
      <div className="banner-inner">
        <div className="banner-head">
          <span className="banner-icon">
            <IconExternalLink size={17} />
          </span>
          <div className="banner-copy">
            <strong>
              {t(lang, 'pwa.webview.title')}
              {info.appName ? ` (${info.appName})` : ''}
            </strong>
            <p>{t(lang, 'pwa.webview.body')}</p>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={() => setDismissed(true)}
            aria-label={t(lang, 'pwa.webview.dismiss')}
          >
            <IconClose size={17} />
          </button>
        </div>
        <div className="banner-actions">
          <button type="button" className="btn-banner-primary" onClick={() => void handleCopy()}>
            {copied ? <IconCheck size={15} /> : <IconCopy size={15} />}
            <span>{copied ? t(lang, 'pwa.webview.copied') : t(lang, 'pwa.webview.copy')}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
