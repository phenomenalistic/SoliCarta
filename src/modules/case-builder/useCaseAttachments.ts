import type { MutableRefObject } from 'react';
import type { Lang } from '../../engine/schema';
import { deleteEncryptedAttachment } from './attachmentStorage';
import { copyToOwnedBytes, encryptBackupV2WithKey } from './crypto';
import type { GapAnalysis } from './gapChecker';
import { buildLawyerHtmlDossier, downloadHtmlDossierFile } from './htmlExport';
import { AttachmentProcessError, type AttachmentErrorCode } from './media';
import { MAX_ATTACHMENTS, type OarCaseData } from './schema';
import type { PreviewUrlPool, VaultRamSession } from './session';
import { downloadBackupFile } from './storage';
import {
  decryptAllAttachments,
  downloadSinglePdfAttachment,
  encryptAndStoreAttachment,
  zeroByteMap
} from './vaultActions';

interface Deps {
  sessionRef: MutableRefObject<VaultRamSession>;
  poolRef: MutableRefObject<PreviewUrlPool>;
  epochRef: MutableRefObject<number>;
  flushSave: () => Promise<void>;
  updateData: (next: OarCaseData) => void;
  setPreviewUrls: (urls: Record<string, string>) => void;
}

export function createCaseAttachmentActions({
  sessionRef,
  poolRef,
  epochRef,
  flushSave,
  updateData,
  setPreviewUrls
}: Deps) {
  const addAttachments = async (files: File[]): Promise<AttachmentErrorCode | null> => {
    await flushSave();
    const active = sessionRef.current.get();
    if (!active || files.length === 0) return null;
    const epoch = epochRef.current;
    let firstErr: AttachmentErrorCode | null = null;

    for (const file of files) {
      const before = sessionRef.current.get();
      if (epochRef.current !== epoch || !before) break;
      if (before.data.attachments.length >= MAX_ATTACHMENTS) {
        firstErr ??= 'limit';
        break;
      }
      try {
        const meta = await encryptAndStoreAttachment(
          file,
          before.key,
          poolRef.current,
          () => epochRef.current === epoch && sessionRef.current.isUnlocked()
        );
        const after = sessionRef.current.get();
        if (epochRef.current !== epoch || !after) break;
        if (after.data.attachments.length >= MAX_ATTACHMENTS) {
          poolRef.current.revoke(meta.id);
          await deleteEncryptedAttachment(meta.id).catch(() => {});
          firstErr ??= 'limit';
          break;
        }
        updateData({ ...after.data, attachments: [...after.data.attachments, meta] });
        setPreviewUrls(poolRef.current.snapshot());
      } catch (err) {
        firstErr ??= err instanceof AttachmentProcessError ? err.code : 'decode_failed';
      }
    }
    await flushSave();
    return firstErr;
  };

  const updateAttachmentMeta = (id: string, patch: { caption?: string; episodeId?: string }) => {
    const active = sessionRef.current.get();
    if (!active) return;
    const nextList = active.data.attachments.map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    updateData({ ...active.data, attachments: nextList });
  };

  const removeAttachment = async (id: string) => {
    await flushSave();
    const active = sessionRef.current.get();
    if (!active) return;
    poolRef.current.revoke(id);
    setPreviewUrls(poolRef.current.snapshot());
    await deleteEncryptedAttachment(id).catch(() => {});
    const latest = sessionRef.current.get();
    if (!latest) return;
    updateData({ ...latest.data, attachments: latest.data.attachments.filter((a) => a.id !== id) });
    await flushSave();
  };

  const openPdfAttachment = async (id: string) => {
    const active = sessionRef.current.get();
    if (!active) return;
    const meta = active.data.attachments.find((a) => a.id === id && a.mime === 'application/pdf');
    if (meta) await downloadSinglePdfAttachment(meta, active.key);
  };

  const downloadBackup = async () => {
    await flushSave();
    const active = sessionRef.current.get();
    if (!active) return;
    const saltCopy = copyToOwnedBytes(active.salt);
    try {
      const rawMap = await decryptAllAttachments(active.data.attachments, active.key);
      try {
        const envV2 = await encryptBackupV2WithKey(
          active.data, rawMap, active.key, saltCopy, active.iterations
        );
        downloadBackupFile(envV2);
      } finally {
        zeroByteMap(rawMap);
      }
    } finally {
      saltCopy.fill(0);
    }
  };

  const downloadHtmlDossier = async (
    lang: Lang,
    analysis: GapAnalysis,
    includeGaps = false
  ) => {
    await flushSave();
    const active = sessionRef.current.get();
    if (!active) return;
    const rawMap = await decryptAllAttachments(active.data.attachments, active.key);
    try {
      const html = buildLawyerHtmlDossier({
        lang,
        data: active.data,
        analysis,
        attachmentBytes: rawMap,
        includeGaps
      });
      downloadHtmlDossierFile(html);
    } finally {
      zeroByteMap(rawMap);
    }
  };

  return {
    addAttachments,
    updateAttachmentMeta,
    removeAttachment,
    openPdfAttachment,
    downloadBackup,
    downloadHtmlDossier
  };
}
