import { useEffect, useRef, useState } from 'react';
import {
  CorruptedVaultError,
  WrongPinError,
  decryptEnvelopeWithPin,
  encryptCaseWithKey,
  encryptCaseWithPin,
  isWebCryptoAvailable
} from './crypto';
import {
  clearLegacyEpisodes,
  createEmptyCase,
  readLegacyEpisodes,
  type EncryptedEnvelope,
  type OarCaseData
} from './schema';
import { VaultRamSession } from './session';
import {
  deleteVaultEnvelope,
  downloadBackupFile,
  loadVaultEnvelope,
  requestPersistentStorage,
  saveVaultEnvelope,
  type PersistStatus
} from './storage';

export type VaultLifecycle = 'loading' | 'setup' | 'locked' | 'unlocked';
export type RestoreResult = 'ok' | 'wrong_pin' | 'corrupted';

export function useVaultController(onQuickHide: () => void) {
  const sessionRef = useRef(new VaultRamSession());
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());

  const [vaultState, setVaultState] = useState<VaultLifecycle>('loading');
  const [envelope, setEnvelope] = useState<EncryptedEnvelope | null>(null);
  const [caseData, setCaseData] = useState<OarCaseData | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [persistStatus, setPersistStatus] = useState<PersistStatus>('unsupported');
  const [legacyCount, setLegacyCount] = useState(0);
  const cryptoSupported = isWebCryptoAvailable();

  useEffect(() => {
    let active = true;
    setLegacyCount(readLegacyEpisodes().length);
    void (async () => {
      try {
        const [stored, persisted] = await Promise.all([loadVaultEnvelope(), requestPersistentStorage()]);
        if (!active) return;
        setPersistStatus(persisted);
        setEnvelope(stored);
        setVaultState(stored ? 'locked' : 'setup');
      } catch {
        if (active) setVaultState('setup');
      }
    })();
    return () => {
      active = false;
      sessionRef.current.wipe();
    };
  }, []);

  const quickHide = () => {
    sessionRef.current.wipe();
    setCaseData(null);
    setErrorKey(null);
    setVaultState(envelope ? 'locked' : 'setup');
    onQuickHide();
  };

  const createVault = async (pin: string) => {
    setBusy(true);
    setErrorKey(null);
    try {
      const initial = createEmptyCase();
      const legacy = readLegacyEpisodes();
      if (legacy.length > 0) initial.incidents = legacy;
      const created = await encryptCaseWithPin(initial, pin);
      await saveVaultEnvelope(created.envelope);
      if (legacy.length > 0) {
        clearLegacyEpisodes();
        setLegacyCount(0);
      }
      setPersistStatus(await requestPersistentStorage());
      sessionRef.current.unlock({
        key: created.key,
        salt: created.salt,
        iterations: created.iterations,
        data: created.data
      });
      setEnvelope(created.envelope);
      setCaseData(created.data);
      setVaultState('unlocked');
    } catch {
      setErrorKey('case.vault.errCorrupted');
    } finally {
      setBusy(false);
    }
  };

  const unlockVault = async (pin: string) => {
    if (!envelope) return;
    setBusy(true);
    setErrorKey(null);
    try {
      const unlocked = await decryptEnvelopeWithPin(envelope, pin);
      sessionRef.current.unlock(unlocked);
      setCaseData(unlocked.data);
      setVaultState('unlocked');
    } catch (err) {
      setErrorKey(err instanceof CorruptedVaultError ? 'case.vault.errCorrupted' : 'case.vault.errWrongPin');
    } finally {
      setBusy(false);
    }
  };

  const restoreBackup = async (imported: EncryptedEnvelope, pin: string): Promise<RestoreResult> => {
    setBusy(true);
    try {
      const unlocked = await decryptEnvelopeWithPin(imported, pin);
      await saveVaultEnvelope(imported);
      sessionRef.current.unlock(unlocked);
      setEnvelope(imported);
      setCaseData(unlocked.data);
      setErrorKey(null);
      setVaultState('unlocked');
      return 'ok';
    } catch (err) {
      return err instanceof WrongPinError ? 'wrong_pin' : 'corrupted';
    } finally {
      setBusy(false);
    }
  };

  const updateData = (next: OarCaseData) => {
    setCaseData(next);
    sessionRef.current.updateData(next);
    setSaving(true);
    saveChainRef.current = saveChainRef.current
      .then(async () => {
        const active = sessionRef.current.get();
        if (!active) return;
        const freshEnv = await encryptCaseWithKey(next, active.key, active.salt, active.iterations);
        await saveVaultEnvelope(freshEnv);
        setEnvelope(freshEnv);
      })
      .catch(() => {})
      .finally(() => setSaving(false));
  };

  const downloadBackup = async () => {
    await saveChainRef.current;
    const active = sessionRef.current.get();
    if (!active) return;
    const freshEnv = await encryptCaseWithKey(active.data, active.key, active.salt, active.iterations);
    setEnvelope(freshEnv);
    downloadBackupFile(freshEnv);
  };

  const wipeVault = async () => {
    sessionRef.current.wipe();
    await deleteVaultEnvelope();
    clearLegacyEpisodes();
    setLegacyCount(0);
    setEnvelope(null);
    setCaseData(null);
    setErrorKey(null);
    setVaultState('setup');
  };

  return {
    vaultState, caseData, busy, saving, errorKey, persistStatus, legacyCount, cryptoSupported,
    quickHide, createVault, unlockVault, restoreBackup, updateData, downloadBackup, wipeVault
  };
}
