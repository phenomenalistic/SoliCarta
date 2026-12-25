import { ATTACHMENTS_STORE, openVaultDb } from './storage';

export interface StoredEncryptedAttachment {
  id: string;
  iv: Uint8Array;
  ct: ArrayBuffer;
}

function isValidRecord(val: unknown): val is StoredEncryptedAttachment {
  if (!val || typeof val !== 'object') return false;
  const rec = val as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    rec.id.length > 0 &&
    rec.iv instanceof Uint8Array &&
    rec.ct instanceof ArrayBuffer
  );
}

export async function saveEncryptedAttachment(record: StoredEncryptedAttachment): Promise<void> {
  const db = await openVaultDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ATTACHMENTS_STORE, 'readwrite');
      tx.objectStore(ATTACHMENTS_STORE).put(record, record.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save attachment'));
    });
  } finally {
    db.close();
  }
}

export async function loadEncryptedAttachment(
  id: string
): Promise<StoredEncryptedAttachment | null> {
  const db = await openVaultDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(ATTACHMENTS_STORE, 'readonly');
      const req = tx.objectStore(ATTACHMENTS_STORE).get(id);
      req.onsuccess = () => {
        resolve(isValidRecord(req.result) ? req.result : null);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read attachment'));
    });
  } finally {
    db.close();
  }
}

export async function loadAllEncryptedAttachments(): Promise<
  Record<string, StoredEncryptedAttachment>
> {
  const db = await openVaultDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(ATTACHMENTS_STORE, 'readonly');
      const store = tx.objectStore(ATTACHMENTS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const map: Record<string, StoredEncryptedAttachment> = {};
        const items = Array.isArray(req.result) ? req.result : [];
        for (const item of items) {
          if (isValidRecord(item)) map[item.id] = item;
        }
        resolve(map);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to list attachments'));
    });
  } finally {
    db.close();
  }
}

export async function deleteEncryptedAttachment(id: string): Promise<void> {
  const db = await openVaultDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ATTACHMENTS_STORE, 'readwrite');
      tx.objectStore(ATTACHMENTS_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete attachment'));
    });
  } finally {
    db.close();
  }
}

export async function clearAllEncryptedAttachments(): Promise<void> {
  const db = await openVaultDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ATTACHMENTS_STORE, 'readwrite');
      tx.objectStore(ATTACHMENTS_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to clear attachments'));
    });
  } finally {
    db.close();
  }
}

export async function replaceAllEncryptedAttachments(
  records: StoredEncryptedAttachment[]
): Promise<void> {
  const db = await openVaultDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ATTACHMENTS_STORE, 'readwrite');
      const store = tx.objectStore(ATTACHMENTS_STORE);
      store.clear();
      for (const rec of records) {
        store.put(rec, rec.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to replace attachments'));
    });
  } finally {
    db.close();
  }
}
