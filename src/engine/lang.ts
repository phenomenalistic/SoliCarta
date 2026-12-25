import type { Lang } from './schema';

export const LANG_STORAGE_KEY = 'solicarta_lang_v1';
export const SUPPORTED_LANGS: readonly Lang[] = ['ar', 'en', 'es', 'fr', 'ru', 'uk'];

export const LANG_NATIVE_NAMES: Record<Lang, string> = {
  ar: 'العربية',
  en: 'English',
  es: 'Español',
  fr: 'Français',
  ru: 'Русский',
  uk: 'Українська'
};

const SUPPORTED_SET = new Set<string>(SUPPORTED_LANGS);

export function isSupportedLang(value: unknown): value is Lang {
  return typeof value === 'string' && SUPPORTED_SET.has(value);
}

export function isRtlLang(lang: Lang): boolean {
  return lang === 'ar';
}

export function getLangDir(lang: Lang): 'rtl' | 'ltr' {
  return isRtlLang(lang) ? 'rtl' : 'ltr';
}

export function detectInitialLang(
  saved: string | null | undefined,
  browserLangs?: readonly string[] | null
): Lang {
  if (isSupportedLang(saved)) return saved;
  const list = browserLangs ?? [];
  for (const raw of list) {
    const code = raw.toLowerCase().split(/[-_]/)[0];
    if (isSupportedLang(code)) return code;
  }
  return 'en';
}

export function resolveBrowserLang(): Lang {
  let saved: string | null = null;
  try {
    saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_STORAGE_KEY) : null;
  } catch {
    saved = null;
  }
  const navLangs =
    typeof navigator !== 'undefined'
      ? navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : [];
  return detectInitialLang(saved, navLangs);
}
