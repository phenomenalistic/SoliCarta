import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconDownload, IconInfo, IconPrinter, IconShieldCheck } from '../../ui/Icons';
import { BackupRestoreControl } from './BackupRestoreControl';
import {
  EVIDENCE_ITEM_IDS,
  EVIDENCE_STATUSES,
  type EncryptedEnvelope,
  type EvidenceItemId,
  type EvidenceMap,
  type EvidenceStatus
} from './schema';
import type { PersistStatus } from './storage';
import type { RestoreResult } from './useVaultController';
import { WipeConfirmControl } from './WipeConfirmControl';

interface Props {
  lang: Lang;
  busy: boolean;
  persistStatus: PersistStatus;
  evidence: EvidenceMap;
  evidenceNotes: string;
  onEvidenceChange: (next: EvidenceMap) => void;
  onNotesChange: (notes: string) => void;
  onPrintPdf: () => void;
  onDownloadBackup: () => Promise<void>;
  onRestoreBackup: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
  onWipeVault: () => Promise<void>;
}

export function StepEvidenceExport({
  lang,
  busy,
  persistStatus,
  evidence,
  evidenceNotes,
  onEvidenceChange,
  onNotesChange,
  onPrintPdf,
  onDownloadBackup,
  onRestoreBackup,
  onWipeVault
}: Props) {
  const [restoredNotice, setRestoredNotice] = useState(false);

  const setItemStatus = (id: EvidenceItemId, status: EvidenceStatus) => {
    onEvidenceChange({ ...evidence, [id]: status });
  };

  return (
    <div className="case-step-stack">
      <div className="case-step-card">
        <h2 className="case-step-title">{t(lang, 'case.evidence.title')}</h2>
        <p className="case-step-hint">{t(lang, 'case.evidence.hint')}</p>

        <div className="evidence-list">
          {EVIDENCE_ITEM_IDS.map((id) => (
            <div key={id} className="evidence-row">
              <span className="evidence-label">{t(lang, `case.ev.${id}`)}</span>
              <div className="evidence-seg" role="group" aria-label={t(lang, `case.ev.${id}`)}>
                {EVIDENCE_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`ev-btn ev-${st} ${evidence[id] === st ? 'is-active' : ''}`.trim()}
                    aria-pressed={evidence[id] === st}
                    onClick={() => setItemStatus(id, st)}
                  >
                    {t(lang, `case.ev.${st}`)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="evidence-deleted-tip">
          <IconInfo size={15} />
          <span>{t(lang, 'case.evidence.deletedTip')}</span>
        </p>

        <label className="evidence-notes-field">
          {t(lang, 'case.evidence.notesLabel')}
          <textarea
            rows={3}
            value={evidenceNotes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder={t(lang, 'case.evidence.notesPh')}
          />
        </label>
      </div>

      <div className="case-step-card">
        <h2 className="case-step-title">{t(lang, 'case.export.title')}</h2>

        <div className="export-channel">
          <strong>{t(lang, 'case.export.pdfTitle')}</strong>
          <p>{t(lang, 'case.export.pdfHint')}</p>
          <button type="button" className="btn-primary btn-full" onClick={onPrintPdf}>
            <IconPrinter size={17} />
            <span>{t(lang, 'case.export.pdfBtn')}</span>
          </button>
        </div>

        <div className="export-channel">
          <strong>{t(lang, 'case.export.backupTitle')}</strong>
          <p>{t(lang, 'case.export.backupHint')}</p>
          <p className="storage-sub-note">
            <IconShieldCheck size={14} />
            <span>
              {t(
                lang,
                persistStatus === 'persisted'
                  ? 'case.storage.persisted'
                  : 'case.storage.bestEffort'
              )}
            </span>
          </p>
          <div className="vault-btn-row">
            <button type="button" className="btn-secondary" onClick={() => void onDownloadBackup()}>
              <IconDownload size={16} />
              <span>{t(lang, 'case.export.downloadBtn')}</span>
            </button>
            <BackupRestoreControl
              lang={lang}
              buttonLabelKey="case.export.importBtn"
              busy={busy}
              onRestore={onRestoreBackup}
              onSuccess={() => setRestoredNotice(true)}
            />
          </div>
          {restoredNotice && (
            <p className="vault-success">{t(lang, 'case.vault.restoreSuccess')}</p>
          )}
        </div>

        <div className="export-channel danger-channel">
          <strong>{t(lang, 'case.export.wipeTitle')}</strong>
          <WipeConfirmControl
            lang={lang}
            triggerLabelKey="case.export.wipeBtn"
            onConfirm={onWipeVault}
          />
        </div>
      </div>
    </div>
  );
}
