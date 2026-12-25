import { useEffect, useState } from 'react';
import { t } from './engine/content';
import type { Lang } from './engine/schema';
import { CaseBuilder } from './modules/case-builder/CaseBuilder';
import { EmergencyFlow } from './modules/emergency/EmergencyFlow';
import { usePwaStatus } from './pwa/offline';
import { trackEvent } from './telemetry/beacon';
import { IconAlert, IconBrand, IconFolder } from './ui/Icons';
import { UpdateBanner } from './ui/StatusBanners';
import { WebViewBanner } from './ui/WebViewBanner';

const LANG_KEY = 'solicarta_lang_v1';

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'ru' || saved === 'en' || saved === 'es') return saved;
    } catch {
      // ignore storage errors
    }
    return 'ru';
  });
  const [tab, setTab] = useState<'emergency' | 'case'>('emergency');
  const [caseHidden, setCaseHidden] = useState(false);
  const [glassMode, setGlassMode] = useState(false);
  const { offlineState, updateAvailable, applyUpdate } = usePwaStatus();

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = 'ltr';
    document.title = t(lang, 'brand.tagline');
  }, [lang]);

  useEffect(() => {
    trackEvent({ event: 'app_open', module: 'emergency', lang });
  }, []);

  const hideChrome = glassMode && tab === 'emergency';

  const handleQuickHideCase = () => {
    setCaseHidden(true);
    setTab('emergency');
  };

  return (
    <div className={`app-shell ${hideChrome ? 'is-glass-mode' : ''}`.trim()}>
      {!hideChrome && (
        <header className="app-header no-print">
          <div className="brand-bar">
            <span className="brand-mark">
              <IconBrand size={22} />
              <span>{t(lang, 'brand.name')}</span>
            </span>
            <div className="lang-switch" role="group" aria-label={t(lang, 'nav.langLabel')}>
              {(['ru', 'en', 'es'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={lang === code ? 'active' : ''}
                  aria-pressed={lang === code}
                  onClick={() => setLang(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Main">
            <button
              type="button"
              className={tab === 'emergency' ? 'active' : ''}
              onClick={() => setTab('emergency')}
            >
              <IconAlert size={17} />
              <span>{t(lang, 'nav.emergency')}</span>
            </button>
            <button
              type="button"
              className={tab === 'case' ? 'active' : ''}
              onClick={() => setTab('case')}
            >
              <IconFolder size={17} />
              <span>{t(lang, 'nav.case')}</span>
            </button>
          </nav>
        </header>
      )}

      {!hideChrome && (
        <div className="banners-stack">
          <WebViewBanner lang={lang} />
          <UpdateBanner lang={lang} visible={updateAvailable} onApply={applyUpdate} />
        </div>
      )}

      <main className={`app-main ${hideChrome ? 'is-glass-main' : ''}`.trim()}>
        {tab === 'emergency' ? (
          <EmergencyFlow
            lang={lang}
            offlineState={offlineState}
            onGlassModeChange={setGlassMode}
          />
        ) : (
          <CaseBuilder
            lang={lang}
            hidden={caseHidden}
            onQuickHide={handleQuickHideCase}
            onReveal={() => setCaseHidden(false)}
          />
        )}
      </main>
    </div>
  );
}
