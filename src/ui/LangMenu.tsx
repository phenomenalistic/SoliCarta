import { useEffect, useRef, useState } from 'react';
import { t } from '../engine/content';
import { LANG_NATIVE_NAMES } from '../engine/lang';
import type { Lang } from '../engine/schema';
import { IconCheck, IconChevronDown } from './Icons';

interface Props {
  lang: Lang;
  onSelect: (next: Lang) => void;
}

const MENU_LANGS: readonly Lang[] = ['ar', 'en', 'es', 'fr', 'ru', 'uk'];

export function LangMenu({ lang, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleChoose = (code: Lang) => {
    setOpen(false);
    onSelect(code);
    btnRef.current?.focus();
  };

  return (
    <div className="lang-menu" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="lang-menu-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t(lang, 'nav.langLabel')}: ${LANG_NATIVE_NAMES[lang]}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="lang-menu-code">{lang.toUpperCase()}</span>
        <IconChevronDown size={14} className={open ? 'lang-caret is-open' : 'lang-caret'} />
      </button>

      {open && (
        <div className="lang-popover" role="menu" aria-label={t(lang, 'nav.langLabel')}>
          {MENU_LANGS.map((code) => {
            const active = code === lang;
            return (
              <button
                key={code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={active ? 'lang-option is-active' : 'lang-option'}
                onClick={() => handleChoose(code)}
              >
                <span className="lang-option-label">
                  <span>{LANG_NATIVE_NAMES[code]}</span>
                  <span className="lang-option-code"> · {code.toUpperCase()}</span>
                </span>
                {active && <IconCheck size={15} className="lang-option-check" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
