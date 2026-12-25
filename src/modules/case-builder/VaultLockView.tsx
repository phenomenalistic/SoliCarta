import { useState, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconKey, IconLock, IconShieldCheck } from '../../ui/Icons';
import { BackupRestoreControl } from './BackupRestoreControl';
import { MIN_PIN_LENGTH } from './crypto';
import type { EncryptedEnvelope } from './schema';
import type { RestoreResult } from './useVaultController';
import { WipeConfirmControl } from './WipeConfirmControl';

interface Props {
  lang: Lang;
  mode: 'setup' | 'locked';
  busy: boolean;
  errorKey: string | null;
  cryptoSupported: boolean;
  legacyCount: number;
  onCreate: (pin: string) => Promise<void>;
  onUnlock: (pin: string) => Promise<void>;
  onRestoreBackup: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
  onWipe: () => Promise<void>;
}

export function VaultLockView({
  lang,
  mode,
  busy,
  errorKey,
  cryptoSupported,
  legacyCount,
  onCreate,
  onUnlock,
  onRestoreBackup,
  onWipe
}: Props) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [localErr, setLocalErr] = useState<string | null>(null);
  const activeError = localErr ?? errorKey;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    if (pin.length < MIN_PIN_LENGTH) {
      setLocalErr('case.vault.errShortPin');
      return;
    }
    if (mode === 'setup') {
      if (pin !== confirmPin) {
        setLocalErr('case.vault.errPinMismatch');
        return;
      }
      await onCreate(pin);
    } else {
      await onUnlock(pin);
    }
    setPin('');
    setConfirmPin('');
  };

  if (!cryptoSupported) {
    return (
      <section className="case-locked">
        <span className="case-locked-icon"><IconLock size={28} /></span>
        <h1 className="page-title">{t(lang, 'case.title')}</h1>
        <p className="vault-error">{t(lang, 'case.vault.errNoCrypto')}</p>
      </section>
    );
  }

  return (
    <section className="case-locked">
      <span className="case-locked-icon">
        {mode === 'setup' ? <IconShieldCheck size={28} /> : <IconLock size={28} />}
      </span>
      <h1 className="page-title">
        {t(lang, mode === 'setup' ? 'case.vault.setupTitle' : 'case.vault.unlockTitle')}
      </h1>
      <p className="subtitle">
        {t(lang, mode === 'setup' ? 'case.vault.setupBody' : 'case.vault.unlockBody')}
      </p>

      {mode === 'setup' && legacyCount > 0 && (
        <p className="vault-notice">{t(lang, 'case.vault.legacyNotice')}</p>
      )}

      <form className="vault-pin-form" onSubmit={(e) => void handleSubmit(e)}>
        <label>
          {t(lang, 'case.vault.pinLabel')}
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder={t(lang, 'case.vault.pinPlaceholder')}
            autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
            required
            disabled={busy}
          />
        </label>
        {mode === 'setup' && (
          <label>
            {t(lang, 'case.vault.pinConfirmLabel')}
            <input
              type="password"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              autoComplete="new-password"
              required
              disabled={busy}
            />
          </label>
        )}
        {activeError && <p className="vault-error">{t(lang, activeError)}</p>}
        <button type="submit" className="btn-primary btn-full" disabled={busy}>
          <IconKey size={16} />
          <span>
            {busy
              ? t(lang, 'case.vault.unlocking')
              : t(lang, mode === 'setup' ? 'case.vault.createBtn' : 'case.vault.unlockBtn')}
          </span>
        </button>
      </form>

      <div className="vault-secondary-actions">
        <BackupRestoreControl
          lang={lang}
          buttonLabelKey="case.vault.restoreBtn"
          busy={busy}
          onRestore={onRestoreBackup}
        />

        {mode === 'locked' && (
          <WipeConfirmControl
            lang={lang}
            triggerLabelKey="case.vault.forgotToggle"
            subtle
            disabled={busy}
            onConfirm={onWipe}
          />
        )}
      </div>
    </section>
  );
}
