import { EncryptedEnvelopeSchema, type EncryptedEnvelope } from './schema';

export const DB_NAME = 'solicarta_vault_db';
export const DB_VERSION = 2;
export const VAULT_STORE = 'vault';
export const ATTACHMENTS_STORE = 'attachments';
const RECORD_KEY = 'primary';

export type PersistStatus = 'persisted' | 'best-effort' | 'unsupported';

export function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(VAULT_STORE)) {
        db.createObjectStore(VAULT_STORE);
      }
      if (!db.objectStoreNames.contains(ATTACHMENTS_STORE)) {
        db.createObjectStore(ATTACHMENTS_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadVaultEnvelope(): Promise<EncryptedEnvelope | null> {
  const db = await openVaultDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(VAULT_STORE, 'readonly');
      const req = tx.objectStore(VAULT_STORE).get(RECORD_KEY);
      req.onsuccess = () => {
        if (!req.result) {
          resolve(null);
          return;
        }
        const parsed = EncryptedEnvelopeSchema.safeParse(req.result);
        if (!parsed.success) {
          reject(new Error("Stored vault envelope is unreadable"));
          return;
        }
        resolve(parsed.data);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read vault'));
    });
  } finally {
    db.close();
  }
}

export async function saveVaultEnvelope(envelope: EncryptedEnvelope): Promise<void> {
  const safe = EncryptedEnvelopeSchema.parse(envelope);
  const db = await openVaultDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(VAULT_STORE, 'readwrite');
      tx.objectStore(VAULT_STORE).put(safe, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to write vault'));
    });
  } finally {
    db.close();
  }
}

export async function deleteVaultEnvelope(): Promise<void> {
  const db = await openVaultDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const stores = db.objectStoreNames.contains(ATTACHMENTS_STORE)
        ? [VAULT_STORE, ATTACHMENTS_STORE]
        : [VAULT_STORE];
      const tx = db.transaction(stores, 'readwrite');
      tx.objectStore(VAULT_STORE).clear();
      if (db.objectStoreNames.contains(ATTACHMENTS_STORE)) {
        tx.objectStore(ATTACHMENTS_STORE).clear();
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to wipe vault'));
    });
  } finally {
    db.close();
  }
}

export async function requestPersistentStorage(): Promise<PersistStatus> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
      return 'unsupported';
    }
    const already = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    if (already) return 'persisted';
    const granted = await navigator.storage.persist();
    return granted ? 'persisted' : 'best-effort';
  } catch {
    return 'unsupported';
  }
}

export function serializeBackupFile(envelope: EncryptedEnvelope): string {
  return JSON.stringify(EncryptedEnvelopeSchema.parse(envelope), null, 2);
}

export function parseBackupFile(rawText: string): EncryptedEnvelope | null {
  try {
    const parsed = EncryptedEnvelopeSchema.safeParse(JSON.parse(rawText));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function downloadBackupFile(envelope: EncryptedEnvelope): void {
  const json = serializeBackupFile(envelope);
  const blob = new Blob([json], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `foliario-case-${stamp}.foliario`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
