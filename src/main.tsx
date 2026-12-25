import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { loadDictionary } from './engine/content';
import { getLangDir, resolveBrowserLang } from './engine/lang';
import './styles/tokens.css';
import './styles/app.css';
import './styles/glass.css';
import './styles/case.css';

const initialLang = resolveBrowserLang();
document.documentElement.lang = initialLang;
document.documentElement.dir = getLangDir(initialLang);

void loadDictionary(initialLang)
  .catch(() => {})
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App initialLang={initialLang} />
      </StrictMode>
    );
  });
