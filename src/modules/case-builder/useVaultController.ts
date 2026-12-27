import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../../engine/schema';
import { trackEvent } from '../../telemetry/beacon';
import {
  CorruptedVaultError, WrongPinError, decryptEnvelopeWithPin, encryptCaseWithKey,
  isWebCryptoAvailable, type UnlockedVaultResult
} from './crypto';
import {
  clearLegacyEpisodes, readLegacyEpisodes, type EncryptedEnvelope, type OarCaseData
} from './schema';
import { PreviewUrlPool, VaultRamSession } from './session';
import {
  deleteVaultEnvelope, loadVaultEnvelope, requestPersistentStorage,
  saveVaultEnvelope, type PersistStatus
} from './storage';
import { createCaseAttachmentActions } from './useCaseAttachments';
import { hydrateImagePreviews, persistRestoredAttachments } from './vaultActions';
import {
  bindInactivityTimer, bindLifecycleFlush, createNewEncryptedVault,
  createVaultSaveQueue, INACTIVITY_LOCK_MS
} from './vaultLifecycle';
import {
  detachPendingForQuickHide, flushDetachedSnapshot, type DebouncedSaveQueue
} from './vaultSaveQueue';

export type VaultLifecycle = 'loading' | 'setup' | 'locked' | 'unlocked' | 'storage_error';
export type RestoreResult = 'ok' | 'wrong_pin' | 'corrupted';

export function useVaultController(onQuickHide: () => void, lang: Lang) {
  const sessionRef = useRef(new VaultRamSession());
  const poolRef = useRef(new PreviewUrlPool());
  const epochRef = useRef(0);
  const mountedRef = useRef(true);
  const envelopeRef = useRef<EncryptedEnvelope | null>(null);
  const bgSaveRef = useRef<Promise<void>>(Promise.resolve());
  const saveQueueRef = useRef<DebouncedSaveQueue<OarCaseData> | null>(null);

  const [vaultState, setVaultState] = useState<VaultLifecycle>('loading');
  const [envelope, setEnvelope] = useState<EncryptedEnvelope | null>(null);
  const [caseData, setCaseData] = useState<OarCaseData | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [persistStatus, setPersistStatus] = useState<PersistStatus>('unsupported');
  const [legacyCount, setLegacyCount] = useState(0);
  const cryptoSupported = isWebCryptoAvailable();

  if (!saveQueueRef.current) {
    saveQueueRef.current = createVaultSaveQueue(sessionRef, envelopeRef, setSaving, setSaveError);
  }

  const clearPreviews = useCallback(() => { poolRef.current.revokeAll(); setPreviewUrls({}); }, []);

  const clearLockedUi = useCallback((nextState: VaultLifecycle) => {
    sessionRef.current.wipe(); clearPreviews(); setCaseData(null);
    setErrorKey(null); setSaveError(false); setVaultState(nextState);
  }, [clearPreviews]);

  const activateSession = (u: UnlockedVaultResult, env: EncryptedEnvelope) => {
    sessionRef.current.unlock({ key: u.key, salt: u.salt, iterations: u.iterations, data: u.data });
    envelopeRef.current = env; setEnvelope(env); setCaseData(u.data);
    setErrorKey(null); setSaveError(false); setVaultState('unlocked');
  };

  const flushSave = useCallback(() => saveQueueRef.current?.flush() ?? Promise.resolve(), []);
  const retrySave = useCallback(
    () => saveQueueRef.current?.retry(sessionRef.current.get()?.data) ?? Promise.resolve(),
    []
  );

  const reloadVault = useCallback(async () => {
    setVaultState('loading');
    try {
      const [stored, persisted] = await Promise.all([loadVaultEnvelope(), requestPersistentStorage()]);
      if (!mountedRef.current) return;
      setPersistStatus(persisted); envelopeRef.current = stored; setEnvelope(stored);
      setVaultState(stored ? 'locked' : 'setup');
    } catch {
      if (mountedRef.current) setVaultState('storage_error');
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    setLegacyCount(readLegacyEpisodes().length);
    void reloadVault();
    const unbind = bindLifecycleFlush(() => { void saveQueueRef.current?.flush(); });
    return () => {
      mountedRef.current = false; unbind(); epochRef.current += 1;
      saveQueueRef.current?.cancel(); sessionRef.current.wipe(); poolRef.current.revokeAll();
    };
  }, [reloadVault]);

  const softLock = useCallback(async () => {
    const startEpoch = epochRef.current;
    await (saveQueueRef.current?.flush() ?? Promise.resolve());
    if (!mountedRef.current || epochRef.current !== startEpoch || !sessionRef.current.isUnlocked()) return;
    epochRef.current += 1;
    clearLockedUi(envelopeRef.current ? 'locked' : 'setup');
  }, [clearLockedUi]);

  useEffect(() => {
    if (vaultState !== 'unlocked') return;
    return bindInactivityTimer(INACTIVITY_LOCK_MS, () => { void softLock(); });
  }, [vaultState, softLock]);

  const quickHide = () => {
    const detached = detachPendingForQuickHide(saveQueueRef.current, sessionRef.current.get());
    epochRef.current += 1;
    clearLockedUi((envelopeRef.current ?? envelope) ? 'locked' : 'setup');
    onQuickHide();
    if (detached) {
      const idle = saveQueueRef.current?.whenIdle() ?? Promise.resolve();
      bgSaveRef.current = flushDetachedSnapshot(detached, idle, (env) => { envelopeRef.current = env; });
    }
  };

  const createVault = async (pin: string) => {
    setBusy(true); setErrorKey(null); saveQueueRef.current?.cancel();
    const epoch = ++epochRef.current; clearPreviews();
    try {
      const { created, hadLegacy, persistStatus: ps } = await createNewEncryptedVault(pin);
      if (hadLegacy) setLegacyCount(0);
      setPersistStatus(ps);
      if (epochRef.current !== epoch) { created.salt.fill(0); return; }
      activateSession(created, created.envelope);
      trackEvent({ event: 'case_start', module: 'case', outcome: 'new', lang });
    } catch { setErrorKey('case.vault.errCorrupted'); } finally { setBusy(false); }
  };

  const unlockVault = async (pin: string) => {
    await bgSaveRef.current.catch(() => {});
    const targetEnv = envelopeRef.current ?? envelope;
    if (!targetEnv) return;
    setBusy(true); setErrorKey(null);
    const epoch = ++epochRef.current; clearPreviews();
    try {
      const unlocked = await decryptEnvelopeWithPin(targetEnv, pin);
      if (epochRef.current !== epoch) { unlocked.salt.fill(0); return; }
      activateSession(unlocked, targetEnv);
      const isValid = () => epochRef.current === epoch && sessionRef.current.isUnlocked();
      void hydrateImagePreviews(unlocked.data.attachments, unlocked.key, poolRef.current, isValid)
        .then(() => { if (isValid()) setPreviewUrls(poolRef.current.snapshot()); });
    } catch (err) {
      setErrorKey(err instanceof CorruptedVaultError ? 'case.vault.errCorrupted' : 'case.vault.errWrongPin');
    } finally { setBusy(false); }
  };

  const restoreBackup = async (imported: EncryptedEnvelope, pin: string): Promise<RestoreResult> => {
    setBusy(true); saveQueueRef.current?.cancel();
    const epoch = ++epochRef.current; clearPreviews();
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
    } catch (err) { return err instanceof WrongPinError ? 'wrong_pin' : 'corrupted'; } finally { setBusy(false); }
  };

  const updateData = (next: OarCaseData) => {
    setCaseData(next); sessionRef.current.updateData(next); saveQueueRef.current?.schedule(next);
  };

  const wipeVault = async () => {
    epochRef.current += 1; saveQueueRef.current?.cancel(); await bgSaveRef.current.catch(() => {});
    await deleteVaultEnvelope(); clearLegacyEpisodes(); setLegacyCount(0);
    envelopeRef.current = null; setEnvelope(null); clearLockedUi('setup');
  };

  const attActions = createCaseAttachmentActions({
    sessionRef, poolRef, epochRef, flushSave, updateData, setPreviewUrls
  });

  return {
    vaultState, caseData, previewUrls, busy, saving, saveError, errorKey, persistStatus, legacyCount, cryptoSupported,
    quickHide, flushSave, retrySave, reloadVault, createVault, unlockVault, restoreBackup, updateData, wipeVault, ...attActions
  };
}
