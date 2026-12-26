import esDict from '../../content/i18n/es.json';
import type { Lang } from './schema';

export type Dictionary = Record<string, string>;

const ES_DICT: Dictionary = esDict;

const loadedDicts: Partial<Record<Lang, Dictionary>> = {
  es: ES_DICT
};

const dictLoaders: Record<Exclude<Lang, 'es'>, () => Promise<{ default: Dictionary }>> = {
  ar: () => import('../../content/i18n/ar.json'),
  en: () => import('../../content/i18n/en.json'),
  fr: () => import('../../content/i18n/fr.json'),
  ru: () => import('../../content/i18n/ru.json'),
  uk: () => import('../../content/i18n/uk.json')
};

const pendingLoads: Partial<Record<Lang, Promise<Dictionary>>> = {};

export function isDictLoaded(lang: Lang): boolean {
  return Boolean(loadedDicts[lang]);
}

export function getLoadedDictionary(lang: Lang): Dictionary | undefined {
  return loadedDicts[lang];
}

export function loadDictionary(lang: Lang): Promise<Dictionary> {
  const cached = loadedDicts[lang];
  if (cached) return Promise.resolve(cached);
  const inflight = pendingLoads[lang];
  if (inflight) return inflight;

  const loader = dictLoaders[lang as Exclude<Lang, 'es'>];
  const promise = loader()
    .then((mod) => {
      const dict = mod.default;
      loadedDicts[lang] = dict;
      delete pendingLoads[lang];
      return dict;
    })
    .catch((err) => {
      delete pendingLoads[lang];
      throw err;
    });

  pendingLoads[lang] = promise;
  return promise;
}

export function t(lang: Lang, key: string): string {
  return loadedDicts[lang]?.[key] ?? ES_DICT[key] ?? key;
}

export function tEs(key: string): string {
  return ES_DICT[key] ?? key;
}
