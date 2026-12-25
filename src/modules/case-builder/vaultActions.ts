import {
  loadAllEncryptedAttachments,
  loadEncryptedAttachment,
  replaceAllEncryptedAttachments,
  saveEncryptedAttachment,
  type StoredEncryptedAttachment
} from './attachmentStorage';
import { decryptBinaryWithKey, encryptBinaryWithKey } from './crypto';
import { safeDownloadName } from './htmlExportParts';
import { processAttachmentFile } from './media';
import type { AttachmentMeta } from './schema';
import type { PreviewUrlPool } from './session';

export function zeroByteMap(map: Record<string, Uint8Array>): void {
  for (const bytes of Object.values(map)) {
    bytes.fill(0);
  }
}

export async function hydrateImagePreviews(
  metas: AttachmentMeta[],
  key: CryptoKey,
  pool: PreviewUrlPool,
  isStillValid: () => boolean
): Promise<void> {
  const images = metas.filter((m) => m.mime === 'image/jpeg');
  if (images.length === 0) return;
  const stored = await loadAllEncryptedAttachments();
  if (!isStillValid()) return;

  for (const meta of images) {
    if (!isStillValid()) return;
    const rec = stored[meta.id];
    if (!rec) continue;
    let bytes: Uint8Array<ArrayBuffer> | null = null;
    try {
      bytes = await decryptBinaryWithKey(rec, key);
      if (isStillValid()) {
        pool.set(meta.id, bytes, 'image/jpeg');
      }
    } catch {
      // skip unreadable item
    } finally {
      bytes?.fill(0);
    }
  }
}

export async function encryptAndStoreAttachment(
  file: File,
  key: CryptoKey,
  pool: PreviewUrlPool,
  isStillValid: () => boolean
): Promise<AttachmentMeta> {
  const processed = await processAttachmentFile(file);
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    const sealed = await encryptBinaryWithKey(processed.bytes, key);
    await saveEncryptedAttachment({ id, iv: sealed.iv, ct: sealed.ct });
    if (processed.mime === 'image/jpeg' && isStillValid()) {
      pool.set(id, processed.bytes, 'image/jpeg');
    }
    return {
      id,
      caption: '',
      mime: processed.mime,
      sizeBytes: processed.sizeBytes,
      createdAt: new Date().toISOString(),
      fileName: processed.fileName
    };
  } finally {
    processed.bytes.fill(0);
  }
}

export async function decryptAllAttachments(
  metas: AttachmentMeta[],
  key: CryptoKey
): Promise<Record<string, Uint8Array<ArrayBuffer>>> {
  const out: Record<string, Uint8Array<ArrayBuffer>> = {};
  if (metas.length === 0) return out;
  const stored = await loadAllEncryptedAttachments();
  for (const meta of metas) {
    const rec = stored[meta.id];
    if (!rec) continue;
    try {
      out[meta.id] = await decryptBinaryWithKey(rec, key);
    } catch {
      // skip missing or unreadable record
    }
  }
  return out;
}

export async function persistRestoredAttachments(
  attachments: Record<string, Uint8Array<ArrayBuffer>>,
  metas: AttachmentMeta[],
  key: CryptoKey,
  pool: PreviewUrlPool,
  isStillValid: () => boolean
): Promise<void> {
  const records: StoredEncryptedAttachment[] = [];
  try {
    for (const meta of metas) {
      const raw = attachments[meta.id];
      if (!raw) continue;
      const sealed = await encryptBinaryWithKey(raw, key);
      records.push({ id: meta.id, iv: sealed.iv, ct: sealed.ct });
      if (meta.mime === 'image/jpeg' && isStillValid()) {
        pool.set(meta.id, raw, 'image/jpeg');
      }
    }
    await replaceAllEncryptedAttachments(records);
  } finally {
    zeroByteMap(attachments);
  }
}

export async function downloadSinglePdfAttachment(
  meta: AttachmentMeta,
  key: CryptoKey
): Promise<void> {
  const rec = await loadEncryptedAttachment(meta.id);
  if (!rec) return;
  const bytes = await decryptBinaryWithKey(rec, key);
  try {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeDownloadName(meta.fileName || meta.caption || '', `${meta.id}.pdf`);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } finally {
    bytes.fill(0);
  }
}
