import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { isDictLoaded, loadDictionary, t } from './engine/content';
import { getLangDir, LANG_STORAGE_KEY, resolveBrowserLang } from './engine/lang';
import type { Lang } from './engine/schema';
import { CaseBuilder } from './modules/case-builder/CaseBuilder';
import { usePwaStatus } from './pwa/offline';
import { trackEvent } from './telemetry/beacon';
import { LangMenu } from './ui/LangMenu';
import { OfflineBadge, UpdateBanner } from './ui/StatusBanners';
import { WebViewBanner } from './ui/WebViewBanner';

const StatsDashboard = lazy(() => import('./modules/stats/StatsDashboard'));
const AboutModal = lazy(() => import('./modules/about/AboutModal'));

function readRoute(): 'app' | 'stats' {
  if (typeof window === 'undefined') return 'app';
  return window.location.pathname.startsWith('/stats') ? 'stats' : 'app';
}

export function App({ initialLang }: { initialLang?: Lang }) {
  const [lang, setLang] = useState<Lang>(() => initialLang ?? resolveBrowserLang());
  const [dictTick, setDictTick] = useState(0);
  const [route, setRoute] = useState<'app' | 'stats'>(() => readRoute());
  const [aboutOpen, setAboutOpen] = useState(false);
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const trackedOpenRef = useRef(false);
  const langReqRef = useRef(0);
  const { offlineState, updateAvailable, applyUpdate } = usePwaStatus();

  useEffect(() => {
    if (isDictLoaded(lang)) return;
    let active = true;
    void loadDictionary(lang).then(() => { if (active) setDictTick((n) => n + 1); }).catch(() => {});
    return () => { active = false; };
  }, [lang]);

  useEffect(() => {
    try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch { /* ignore */ }
    document.documentElement.lang = lang;
    document.documentElement.dir = getLangDir(lang);
    document.title = route === 'stats'
      ? `${t(lang, 'stats.title')} — ${t(lang, 'brand.name')}`
      : t(lang, 'brand.tagline');
  }, [lang, route, dictTick]);

  const handleSelectLang = useCallback((next: Lang) => {
    if (next === lang && isDictLoaded(next)) return;
    const reqId = ++langReqRef.current;
    if (isDictLoaded(next)) { setLang(next); return; }
    void loadDictionary(next).catch(() => {}).finally(() => {
      if (langReqRef.current === reqId) {
        setLang(next);
        setDictTick((n) => n + 1);
      }
    });
  }, [lang]);

  useEffect(() => {
    if (route === 'app' && !trackedOpenRef.current) {
      trackedOpenRef.current = true;
      trackEvent({ event: 'app_open', module: 'case', lang });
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

  const handleQuickHide = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const isWide = route === 'app' && vaultUnlocked;

  return (
    <div className={isWide ? 'app-shell is-wide' : 'app-shell'}>
      <header className={isWide ? 'app-header is-compact no-print' : 'app-header no-print'}>
        <div className="brand-bar">
          {route === 'stats' ? (
            <button type="button" className="brand-wordmark brand-mark-btn" onClick={() => navigate('app')}>
              <span>{t(lang, 'brand.name')}</span>
              <span className="brand-rule" aria-hidden="true" />
            </button>
          ) : (
            <span className="brand-wordmark">
              <span>{t(lang, 'brand.name')}</span>
              <span className="brand-rule" aria-hidden="true" />
            </span>
          )}
          <LangMenu lang={lang} onSelect={handleSelectLang} />
        </div>
      </header>

      {route === 'app' && (
        <div className="banners-stack no-print">
          <WebViewBanner lang={lang} />
          <UpdateBanner lang={lang} visible={updateAvailable} onApply={applyUpdate} />
        </div>
      )}

      <main className={isWide ? 'app-main is-wizard' : 'app-main'}>
        {route === 'stats' ? (
          <Suspense fallback={<p className="stats-lazy-loading">{t(lang, 'stats.loading')}</p>}>
            <StatsDashboard lang={lang} onBackToApp={() => navigate('app')} />
          </Suspense>
        ) : (
          <CaseBuilder
            lang={lang}
            onQuickHide={handleQuickHide}
            onUnlockedChange={setVaultUnlocked}
          />
        )}
      </main>

      {route === 'app' && (
        <footer className="app-footer no-print">
          <div className="app-footer-inner">
            <OfflineBadge lang={lang} state={offlineState} />
            <span className="footer-sep" aria-hidden="true">·</span>
            <button type="button" className="app-footer-link" onClick={() => setAboutOpen(true)}>
              {t(lang, 'nav.about')}
            </button>
            <span className="footer-sep" aria-hidden="true">·</span>
            <button type="button" className="app-footer-link" onClick={() => navigate('stats')}>
              {t(lang, 'nav.openStats')}
            </button>
          </div>
        </footer>
      )}

      {aboutOpen && (
        <Suspense fallback={null}>
          <AboutModal lang={lang} onClose={() => setAboutOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
