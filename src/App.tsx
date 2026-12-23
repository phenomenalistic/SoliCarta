import { useEffect, useState } from 'react';
import { t } from './engine/content';
import type { Lang } from './engine/schema';
import { EmergencyFlow } from './modules/emergency/EmergencyFlow';
import { CaseBuilder } from './modules/case-builder/CaseBuilder';
import { trackEvent } from './telemetry/beacon';

const LANG_KEY = 'solicarta_lang_v1';

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ru' || saved === 'en' || saved === 'es') return saved;
    return 'ru';
  });
  const [tab, setTab] = useState<'emergency' | 'case'>('emergency');

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
    document.title = t(lang, 'brand.tagline');
  }, [lang]);

  useEffect(() => {
    trackEvent({ event: 'app_open', module: 'emergency', lang });
  }, []);

  return (
    <div className="app-shell">
      <header className="app-header no-print">
        <div className="brand-row">
          <span className="brand-mark">SoliCarta</span>
          <div className="lang-switch" role="group" aria-label="Language">
            {(['ru', 'en', 'es'] as Lang[]).map((code) => (
              <button
                key={code}
                className={lang === code ? 'active' : ''}
                onClick={() => setLang(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <nav className="nav-tabs">
          <button className={tab === 'emergency' ? 'active' : ''} onClick={() => setTab('emergency')}>
            🚨 {t(lang, 'nav.emergency')}
          </button>
          <button className={tab === 'case' ? 'active' : ''} onClick={() => setTab('case')}>
            📁 {t(lang, 'nav.case')}
          </button>
        </nav>
      </header>

      <main className="app-main">
        {tab === 'emergency' ? (
          <EmergencyFlow lang={lang} />
        ) : (
          <CaseBuilder lang={lang} onQuickHide={() => setTab('emergency')} />
        )}
      </main>
    </div>
  );
}
