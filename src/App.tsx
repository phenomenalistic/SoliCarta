import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { isDictLoaded, loadDictionary, t } from './engine/content';
import {
  getLangDir,
  LANG_NATIVE_NAMES,
  LANG_STORAGE_KEY,
  resolveBrowserLang,
  SUPPORTED_LANGS
} from './engine/lang';
import type { Lang } from './engine/schema';
import { CaseBuilder } from './modules/case-builder/CaseBuilder';
import { EmergencyFlow } from './modules/emergency/EmergencyFlow';
import { usePwaStatus } from './pwa/offline';
import { trackEvent } from './telemetry/beacon';
import { IconAlert, IconBrand, IconFolder } from './ui/Icons';
import { UpdateBanner } from './ui/StatusBanners';
import { WebViewBanner } from './ui/WebViewBanner';

const StatsDashboard = lazy(() => import('./modules/stats/StatsDashboard'));

function readRoute(): 'app' | 'stats' {
  if (typeof window === 'undefined') return 'app';
  return window.location.pathname.startsWith('/stats') ? 'stats' : 'app';
}

interface AppProps {
  initialLang?: Lang;
}

export function App({ initialLang }: AppProps) {
  const [lang, setLang] = useState<Lang>(() => initialLang ?? resolveBrowserLang());
  const [dictTick, setDictTick] = useState(0);
  const [route, setRoute] = useState<'app' | 'stats'>(() => readRoute());
  const [tab, setTab] = useState<'emergency' | 'case'>('emergency');
  const [glassMode, setGlassMode] = useState(false);
  const trackedOpenRef = useRef(false);
  const langReqRef = useRef(0);
  const { offlineState, updateAvailable, applyUpdate } = usePwaStatus();

  useEffect(() => {
    if (isDictLoaded(lang)) return;
    let active = true;
    void loadDictionary(lang)
      .then(() => {
        if (active) setDictTick((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = getLangDir(lang);
    document.title = route === 'stats'
      ? `${t(lang, 'stats.title')} — ${t(lang, 'brand.name')}`
      : t(lang, 'brand.tagline');
  }, [lang, route, dictTick]);

  const handleSelectLang = useCallback((next: Lang) => {
    if (next === lang && isDictLoaded(next)) return;
    const reqId = ++langReqRef.current;
    if (isDictLoaded(next)) {
      setLang(next);
      return;
    }
    void loadDictionary(next)
      .catch(() => {})
      .finally(() => {
        if (langReqRef.current === reqId) {
          setLang(next);
          setDictTick((n) => n + 1);
        }
      });
  }, [lang]);

  useEffect(() => {
    if (route === 'app' && !trackedOpenRef.current) {
      trackedOpenRef.current = true;
      trackEvent({ event: 'app_open', module: 'emergency', lang });
    }
  }, [route, lang]);

  useEffect(() => {
    const onPop = () => setRoute(readRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: 'app' | 'stats') => {
    const targetPath = next === 'stats' ? '/stats' : '/';
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setRoute(next);
  }, []);

  const hideChrome = route === 'app' && glassMode && tab === 'emergency';

  return (
    <div className={`app-shell ${hideChrome ? 'is-glass-mode' : ''}`.trim()}>
      {!hideChrome && (
        <header className="app-header no-print">
          <div className="brand-bar">
            {route === 'stats' ? (
              <button type="button" className="brand-mark brand-mark-btn" onClick={() => navigate('app')}>
                <IconBrand size={22} />
                <span>{t(lang, 'brand.name')}</span>
              </button>
            ) : (
              <span className="brand-mark">
                <IconBrand size={22} />
                <span>{t(lang, 'brand.name')}</span>
              </span>
            )}
            <div className="lang-switch" dir="ltr" role="group" aria-label={t(lang, 'nav.langLabel')}>
              {SUPPORTED_LANGS.map((code) => (
                <button
                  key={code}
                  type="button"
                  className={lang === code ? 'active' : ''}
                  aria-pressed={lang === code}
                  aria-label={`${LANG_NATIVE_NAMES[code]} (${code.toUpperCase()})`}
                  title={LANG_NATIVE_NAMES[code]}
                  onClick={() => handleSelectLang(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {route === 'app' && (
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
          )}
        </header>
      )}

      {!hideChrome && route === 'app' && (
        <div className="banners-stack no-print">
          <WebViewBanner lang={lang} />
          <UpdateBanner lang={lang} visible={updateAvailable} onApply={applyUpdate} />
        </div>
      )}

      <main className={`app-main ${hideChrome ? 'is-glass-main' : ''}`.trim()}>
        {route === 'stats' ? (
          <Suspense fallback={<p className="stats-lazy-loading">{t(lang, 'stats.loading')}</p>}>
            <StatsDashboard lang={lang} onBackToApp={() => navigate('app')} />
          </Suspense>
        ) : tab === 'emergency' ? (
          <EmergencyFlow
            lang={lang}
            offlineState={offlineState}
            onGlassModeChange={setGlassMode}
            onOpenStats={() => navigate('stats')}
          />
        ) : (
          <CaseBuilder
            lang={lang}
            onQuickHide={() => setTab('emergency')}
          />
        )}
      </main>
    </div>
  );
}
