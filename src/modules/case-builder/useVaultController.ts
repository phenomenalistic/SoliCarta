import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../../engine/schema';
import { trackEvent } from '../../telemetry/beacon';
import { clearAllEncryptedAttachments } from './attachmentStorage';
import {
  CorruptedVaultError, WrongPinError, decryptEnvelopeWithPin, encryptCaseWithKey,
  encryptCaseWithPin, isWebCryptoAvailable, type UnlockedVaultResult
} from './crypto';
import {
  clearLegacyEpisodes, createEmptyCase, readLegacyEpisodes,
  type EncryptedEnvelope, type OarCaseData
} from './schema';
import { PreviewUrlPool, VaultRamSession } from './session';
import {
  deleteVaultEnvelope, loadVaultEnvelope, requestPersistentStorage,
  saveVaultEnvelope, type PersistStatus
} from './storage';
import { createCaseAttachmentActions } from './useCaseAttachments';
import { hydrateImagePreviews, persistRestoredAttachments } from './vaultActions';

export type VaultLifecycle = 'loading' | 'setup' | 'locked' | 'unlocked';
export type RestoreResult = 'ok' | 'wrong_pin' | 'corrupted';

export function useVaultController(onQuickHide: () => void, lang: Lang) {
  const sessionRef = useRef(new VaultRamSession());
  const poolRef = useRef(new PreviewUrlPool());
  const epochRef = useRef(0);
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());

  const [vaultState, setVaultState] = useState<VaultLifecycle>('loading');
  const [envelope, setEnvelope] = useState<EncryptedEnvelope | null>(null);
  const [caseData, setCaseData] = useState<OarCaseData | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [persistStatus, setPersistStatus] = useState<PersistStatus>('unsupported');
  const [legacyCount, setLegacyCount] = useState(0);
  const cryptoSupported = isWebCryptoAvailable();

  const clearPreviews = () => {
    poolRef.current.revokeAll();
    setPreviewUrls({});
  };

  const activateSession = (u: UnlockedVaultResult, env: EncryptedEnvelope) => {
    sessionRef.current.unlock({ key: u.key, salt: u.salt, iterations: u.iterations, data: u.data });
    setEnvelope(env);
    setCaseData(u.data);
    setErrorKey(null);
    setVaultState('unlocked');
  };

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
      epochRef.current += 1;
      sessionRef.current.wipe();
      poolRef.current.revokeAll();
    };
  }, []);

  const quickHide = () => {
    epochRef.current += 1;
    sessionRef.current.wipe();
    clearPreviews();
    setCaseData(null);
    setErrorKey(null);
    setVaultState(envelope ? 'locked' : 'setup');
    onQuickHide();
  };

  const createVault = async (pin: string) => {
    setBusy(true);
    setErrorKey(null);
    const epoch = ++epochRef.current;
    clearPreviews();
    try {
      const initial = createEmptyCase();
      const legacy = readLegacyEpisodes();
      if (legacy.length > 0) initial.incidents = legacy;
      const created = await encryptCaseWithPin(initial, pin);
      await clearAllEncryptedAttachments().catch(() => {});
      await saveVaultEnvelope(created.envelope);
      if (legacy.length > 0) { clearLegacyEpisodes(); setLegacyCount(0); }
      setPersistStatus(await requestPersistentStorage());
      if (epochRef.current !== epoch) { created.salt.fill(0); return; }
      activateSession(created, created.envelope);
      trackEvent({ event: 'case_start', module: 'case', outcome: 'new', lang });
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
    const epoch = ++epochRef.current;
    clearPreviews();
    try {
      const unlocked = await decryptEnvelopeWithPin(envelope, pin);
      if (epochRef.current !== epoch) { unlocked.salt.fill(0); return; }
      activateSession(unlocked, envelope);
      const isValid = () => epochRef.current === epoch && sessionRef.current.isUnlocked();
      void hydrateImagePreviews(unlocked.data.attachments, unlocked.key, poolRef.current, isValid).then(() => {
        if (isValid()) setPreviewUrls(poolRef.current.snapshot());
      });
    } catch (err) {
      setErrorKey(err instanceof CorruptedVaultError ? 'case.vault.errCorrupted' : 'case.vault.errWrongPin');
    } finally {
      setBusy(false);
    }
  };

  const restoreBackup = async (imported: EncryptedEnvelope, pin: string): Promise<RestoreResult> => {
    setBusy(true);
    const epoch = ++epochRef.current;
    clearPreviews();
    try {
      const unlocked = await decryptEnvelopeWithPin(imported, pin);
      const localEnv = await encryptCaseWithKey(unlocked.data, unlocked.key, unlocked.salt, unlocked.iterations);
      await persistRestoredAttachments(
        unlocked.attachments, unlocked.data.attachments, unlocked.key, poolRef.current, () => epochRef.current === epoch
      );
      await saveVaultEnvelope(localEnv);
      if (epochRef.current !== epoch) { unlocked.salt.fill(0); poolRef.current.revokeAll(); return 'ok'; }
      activateSession(unlocked, localEnv);
      setPreviewUrls(poolRef.current.snapshot());
      trackEvent({ event: 'case_start', module: 'case', outcome: 'restore', lang });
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

  const wipeVault = async () => {
    epochRef.current += 1;
    sessionRef.current.wipe();
    clearPreviews();
    await deleteVaultEnvelope();
    clearLegacyEpisodes();
    setLegacyCount(0);
    setEnvelope(null);
    setCaseData(null);
    setErrorKey(null);
    setVaultState('setup');
  };

  const attActions = createCaseAttachmentActions({
    sessionRef, poolRef, epochRef, saveChainRef, updateData, setPreviewUrls
  });

  return {
    vaultState, caseData, previewUrls, busy, saving, errorKey, persistStatus, legacyCount, cryptoSupported,
    quickHide, createVault, unlockVault, restoreBackup, updateData, wipeVault, ...attActions
  };
}
