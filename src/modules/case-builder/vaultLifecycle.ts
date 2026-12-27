import type { MutableRefObject } from 'react';
import { clearAllEncryptedAttachments } from './attachmentStorage';
import { encryptCaseWithKey, encryptCaseWithPin, type UnlockedVaultResult } from './crypto';
import {
  clearLegacyEpisodes,
  createEmptyCase,
  readLegacyEpisodes,
  type EncryptedEnvelope,
  type OarCaseData
} from './schema';
import type { VaultRamSession } from './session';
import { requestPersistentStorage, saveVaultEnvelope, type PersistStatus } from './storage';
import { DebouncedSaveQueue } from './vaultSaveQueue';

export const INACTIVITY_LOCK_MS = 15 * 60 * 1000;

export function createVaultSaveQueue(
  sessionRef: MutableRefObject<VaultRamSession>,
  envelopeRef: MutableRefObject<EncryptedEnvelope | null>,
  onSavingChange: (saving: boolean) => void,
  onErrorChange: (failed: boolean) => void
): DebouncedSaveQueue<OarCaseData> {
  return new DebouncedSaveQueue<OarCaseData>(
    async (snapshot) => {
      const active = sessionRef.current.get();
      if (!active) return;
      const freshEnv = await encryptCaseWithKey(snapshot, active.key, active.salt, active.iterations);
      await saveVaultEnvelope(freshEnv);
      envelopeRef.current = freshEnv;
    },
    400,
    onSavingChange,
    onErrorChange
  );
}

export async function createNewEncryptedVault(pin: string): Promise<{
  created: UnlockedVaultResult & { envelope: EncryptedEnvelope };
  hadLegacy: boolean;
  persistStatus: PersistStatus;
}> {
  const initial = createEmptyCase();
  const legacy = readLegacyEpisodes();
  if (legacy.length > 0) initial.incidents = legacy;
  const created = await encryptCaseWithPin(initial, pin);
  await clearAllEncryptedAttachments().catch(() => {});
  await saveVaultEnvelope(created.envelope);
  if (legacy.length > 0) clearLegacyEpisodes();
  const persistStatus = await requestPersistentStorage();
  return { created, hadLegacy: legacy.length > 0, persistStatus };
}

export function bindLifecycleFlush(onFlush: () => void): () => void {
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') onFlush();
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', onFlush);
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onFlush);
  };
}

export function bindInactivityTimer(timeoutMs: number, onTimeout: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastReset = 0;

  const schedule = () => {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      onTimeout();
    }, timeoutMs);
  };

  const onActivity = () => {
    const now = Date.now();
    if (now - lastReset < 1000) return;
    lastReset = now;
    schedule();
  };

  schedule();
  window.addEventListener('pointerdown', onActivity, { passive: true });
  window.addEventListener('keydown', onActivity, { passive: true });
  window.addEventListener('input', onActivity, { passive: true });

  return () => {
    if (timer !== null) clearTimeout(timer);
    window.removeEventListener('pointerdown', onActivity);
    window.removeEventListener('keydown', onActivity);
    window.removeEventListener('input', onActivity);
  };
}
