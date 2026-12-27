import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconAlertTriangle, IconEye, IconEyeOff, IconRefresh } from '../../ui/Icons';

export function PinField({
  id, lang, labelKey, placeholder, value, autoComplete, disabled, onChange
}: {
  id: string; lang: Lang; labelKey: string; placeholder?: string;
  value: string; autoComplete: string; disabled: boolean; onChange: (v: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field-block">
      <label htmlFor={id}>{t(lang, labelKey)}</label>
      <div className="password-field-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          disabled={disabled}
        />
        <button
          type="button"
          className="password-toggle-btn"
          aria-label={t(lang, visible ? 'case.vault.hidePin' : 'case.vault.showPin')}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <IconEyeOff size={18} /> : <IconEye size={18} />}
        </button>
      </div>
    </div>
  );
}

export function VaultStorageErrorView({
  lang,
  onRetryLoad
}: {
  lang: Lang;
  onRetryLoad: () => void;
}) {
  return (
    <section className="vault-view">
      <span className="vault-icon-box"><IconAlertTriangle size={22} /></span>
      <h1 className="page-title">{t(lang, 'case.vault.storageErrorTitle')}</h1>
      <p className="subtitle">{t(lang, 'case.vault.storageErrorBody')}</p>
      <button type="button" className="btn-primary btn-full" onClick={onRetryLoad}>
        <IconRefresh size={16} />
        <span>{t(lang, 'case.vault.retryLoadBtn')}</span>
      </button>
    </section>
  );
}
