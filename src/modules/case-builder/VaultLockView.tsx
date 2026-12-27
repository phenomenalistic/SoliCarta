import { useState, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconArrowLeft, IconArrowRight, IconLock } from '../../ui/Icons';
import { BackupRestoreControl } from './BackupRestoreControl';
import { MIN_PIN_LENGTH } from './crypto';
import type { EncryptedEnvelope } from './schema';
import { StartWelcomeView } from './StartWelcomeView';
import type { RestoreResult } from './useVaultController';
import { PassphraseStrengthMeter, PinField, VaultStorageErrorView } from './VaultLockParts';
import { WipeConfirmControl } from './WipeConfirmControl';

interface Props {
  lang: Lang;
  mode: 'setup' | 'locked' | 'storage_error';
  busy: boolean;
  errorKey: string | null;
  cryptoSupported: boolean;
  legacyCount: number;
  onCreate: (pin: string) => Promise<void>;
  onUnlock: (pin: string) => Promise<void>;
  onRestoreBackup: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
  onWipe: () => Promise<void>;
  onRetryLoad?: () => void;
}

export function VaultLockView({
  lang, mode, busy, errorKey, cryptoSupported, legacyCount,
  onCreate, onUnlock, onRestoreBackup, onWipe, onRetryLoad
}: Props) {
  const [showSetupForm, setShowSetupForm] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showRestore, setShowRestore] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);
  const activeError = localErr ?? errorKey;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    if (mode === 'setup') {
      if (pin.length < MIN_PIN_LENGTH) { setLocalErr('case.vault.errShortPin'); return; }
      if (pin !== confirmPin) { setLocalErr('case.vault.errPinMismatch'); return; }
      await onCreate(pin);
    } else {
      if (pin.length < 1) { setLocalErr('case.vault.errWrongPin'); return; }
      await onUnlock(pin);
    }
    setPin('');
    setConfirmPin('');
  };

  if (!cryptoSupported) {
    return (
      <section className="vault-view">
        <span className="vault-icon-box"><IconLock size={22} /></span>
        <h1 className="page-title">{t(lang, 'case.title')}</h1>
        <p className="vault-error">{t(lang, 'case.vault.errNoCrypto')}</p>
      </section>
    );
  }

  if (mode === 'storage_error') {
    return <VaultStorageErrorView lang={lang} onRetryLoad={() => onRetryLoad?.()} />;
  }

  if (mode === 'setup' && !showSetupForm) {
    return (
      <StartWelcomeView
        lang={lang}
        busy={busy}
        legacyCount={legacyCount}
        onStartNew={() => { setLocalErr(null); setShowSetupForm(true); }}
        onRestoreBackup={onRestoreBackup}
      />
    );
  }

  return (
    <section className="vault-view">
      {mode === 'setup' && (
        <button
          type="button"
          className="vault-back-square"
          aria-label={t(lang, 'case.welcome.backBtn')}
          onClick={() => { setShowSetupForm(false); setLocalErr(null); }}
        >
          <IconArrowLeft size={18} />
        </button>
      )}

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
        <div className="pin-field-group">
          <PinField
            id="vault-pin-input"
            lang={lang}
            labelKey={mode === 'setup' ? 'case.vault.pinLabel' : 'case.vault.pinUnlockLabel'}
            placeholder={mode === 'setup' ? t(lang, 'case.vault.pinPlaceholder') : undefined}
            value={pin}
            autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
            disabled={busy}
            onChange={setPin}
          />
          {mode === 'setup' && <PassphraseStrengthMeter lang={lang} pin={pin} />}
        </div>
        {mode === 'setup' && (
          <PinField
            id="vault-confirm-input"
            lang={lang}
            labelKey="case.vault.pinConfirmLabel"
            value={confirmPin}
            autoComplete="new-password"
            disabled={busy}
            onChange={setConfirmPin}
          />
        )}
        {activeError && <p className="vault-error">{t(lang, activeError)}</p>}
        <button type="submit" className="btn-primary btn-full" disabled={busy}>
          <span>
            {busy
              ? t(lang, 'case.vault.unlocking')
              : t(lang, mode === 'setup' ? 'case.vault.createBtn' : 'case.vault.unlockBtn')}
          </span>
          {!busy && <IconArrowRight size={17} />}
        </button>
      </form>

      {mode === 'locked' && (
        <div className="vault-secondary-actions">
          <button
            type="button"
            className="welcome-backup-link"
            aria-expanded={showRestore}
            onClick={() => setShowRestore((v) => !v)}
          >
            {t(lang, 'case.vault.restoreBtn')}
          </button>
          {showRestore && (
            <div className="welcome-restore-box">
              <BackupRestoreControl
                lang={lang}
                buttonLabelKey="case.vault.restoreBtn"
                busy={busy}
                hasExistingVault
                onRestore={onRestoreBackup}
              />
            </div>
          )}
          <details className="danger-details">
            <summary>{t(lang, 'case.vault.forgotToggle')}</summary>
            <div className="danger-details-body">
              <WipeConfirmControl
                lang={lang}
                triggerLabelKey="case.export.wipeBtn"
                fullWidth
                disabled={busy}
                onConfirm={onWipe}
              />
            </div>
          </details>
        </div>
      )}
    </section>
  );
}
