import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconEye, IconEyeOff, IconKey, IconUpload } from '../../ui/Icons';
import type { EncryptedEnvelope } from './schema';
import { parseBackupFile } from './storage';
import type { RestoreResult } from './useVaultController';

interface Props {
  lang: Lang;
  buttonLabelKey: string;
  busy: boolean;
  onRestore: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
  onSuccess?: () => void;
}

export function BackupRestoreControl({
  lang,
  buttonLabelKey,
  busy,
  onRestore,
  onSuccess
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<EncryptedEnvelope | null>(null);
  const [backupPin, setBackupPin] = useState('');
  const [showPin, setShowPin] = useState(false);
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
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pending) return;
    setErrKey(null);
    const result = await onRestore(pending, backupPin);
    if (result === 'ok') {
      setPending(null);
      setBackupPin('');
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
          <div className="field-block">
            <label>{t(lang, 'case.vault.restorePrompt')}</label>
            <div className="password-field-wrap">
              <input
                type={showPin ? 'text' : 'password'}
                value={backupPin}
                onChange={(e) => setBackupPin(e.target.value)}
                placeholder={t(lang, 'case.vault.pinPlaceholder')}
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
            <button type="submit" className="btn-primary" disabled={busy}>
              <IconKey size={15} />
              <span>{t(lang, busy ? 'case.vault.unlocking' : 'case.vault.restoreConfirm')}</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => { setPending(null); setErrKey(null); }}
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
