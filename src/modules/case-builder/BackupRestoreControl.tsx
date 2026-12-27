import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconAlertTriangle, IconEye, IconEyeOff, IconKey, IconUpload } from '../../ui/Icons';
import type { EncryptedEnvelope } from './schema';
import { parseBackupFile } from './storage';
import type { RestoreResult } from './useVaultController';

interface Props {
  lang: Lang;
  buttonLabelKey: string;
  busy: boolean;
  hasExistingVault?: boolean;
  onRestore: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
  onSuccess?: () => void;
}

export function BackupRestoreControl({
  lang,
  buttonLabelKey,
  busy,
  hasExistingVault = false,
  onRestore,
  onSuccess
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<EncryptedEnvelope | null>(null);
  const [backupPin, setBackupPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [overwriteOk, setOverwriteOk] = useState(false);
  const [errKey, setErrKey] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setErrKey(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const parsed = parseBackupFile(await file.text());
    if (!parsed) {
      setErrKey('case.vault.errCorrupted');
      return;
    }
    setPending(parsed);
    setBackupPin('');
    setOverwriteOk(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pending) return;
    if (hasExistingVault && !overwriteOk) return;
    setErrKey(null);
    const result = await onRestore(pending, backupPin);
    if (result === 'ok') {
      setPending(null);
      setBackupPin('');
      setOverwriteOk(false);
      onSuccess?.();
    } else if (result === 'wrong_pin') {
      setErrKey('case.vault.errWrongPin');
    } else {
      setErrKey('case.vault.errCorrupted');
    }
  };

  return (
    <div className="backup-restore-wrap">
      <input
        ref={fileRef}
        type="file"
        accept=".foliario,.solicarta,.json,application/json,application/octet-stream"
        className="sr-only-input"
        onChange={(e) => void handleFileChange(e)}
      />
      <button
        type="button"
        className="btn-secondary"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
      >
        <IconUpload size={16} />
        <span>{t(lang, buttonLabelKey)}</span>
      </button>

      {pending && (
        <form className="inline-restore-form" onSubmit={(e) => void handleSubmit(e)}>
          {hasExistingVault && (
            <div className="restore-overwrite-warn" role="alert">
              <div className="restore-overwrite-head">
                <IconAlertTriangle size={16} />
                <span>{t(lang, 'case.vault.restoreOverwriteWarn')}</span>
              </div>
              <label className="folio-check-row">
                <input
                  type="checkbox"
                  checked={overwriteOk}
                  disabled={busy}
                  onChange={(e) => setOverwriteOk(e.target.checked)}
                />
                <span>{t(lang, 'case.vault.restoreOverwriteCheck')}</span>
              </label>
            </div>
          )}

          <div className="field-block">
            <label>{t(lang, 'case.vault.restorePrompt')}</label>
            <div className="password-field-wrap">
              <input
                type={showPin ? 'text' : 'password'}
                value={backupPin}
                onChange={(e) => setBackupPin(e.target.value)}
                autoComplete="current-password"
                required
                disabled={busy}
              />
              <button
                type="button"
                className="password-toggle-btn"
                aria-label={t(lang, showPin ? 'case.vault.hidePin' : 'case.vault.showPin')}
                onClick={() => setShowPin((v) => !v)}
              >
                {showPin ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
          </div>
          <div className="vault-btn-row">
            <button
              type="submit"
              className="btn-primary"
              disabled={busy || (hasExistingVault && !overwriteOk)}
            >
              <IconKey size={15} />
              <span>{t(lang, busy ? 'case.vault.unlocking' : 'case.vault.restoreConfirm')}</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => { setPending(null); setOverwriteOk(false); setErrKey(null); }}
            >
              {t(lang, 'case.vault.cancelBtn')}
            </button>
          </div>
        </form>
      )}

      {errKey && <p className="vault-error">{t(lang, errKey)}</p>}
    </div>
  );
}
