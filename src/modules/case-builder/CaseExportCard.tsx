import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import {
  IconDownload,
  IconFileText,
  IconPrinter,
  IconShieldCheck,
  IconUnlock
} from '../../ui/Icons';
import { BackupRestoreControl } from './BackupRestoreControl';
import type { EncryptedEnvelope } from './schema';
import type { PersistStatus } from './storage';
import type { RestoreResult } from './useVaultController';

interface Props {
  lang: Lang;
  busy: boolean;
  persistStatus: PersistStatus;
  includeGapsInExport: boolean;
  onToggleIncludeGaps: (next: boolean) => void;
  onPrintPdf: () => void;
  onDownloadHtmlDossier: () => Promise<void>;
  onDownloadBackup: () => Promise<void>;
  onRestoreBackup: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
}

export function CaseExportCard({
  lang,
  busy,
  persistStatus,
  includeGapsInExport,
  onToggleIncludeGaps,
  onPrintPdf,
  onDownloadHtmlDossier,
  onDownloadBackup,
  onRestoreBackup
}: Props) {
  const [restoredNotice, setRestoredNotice] = useState(false);
  const [buildingHtml, setBuildingHtml] = useState(false);
  const [buildingBackup, setBuildingBackup] = useState(false);

  const handleHtmlExport = async () => {
    setBuildingHtml(true);
    try { await onDownloadHtmlDossier(); } finally { setBuildingHtml(false); }
  };

  const handleBackupExport = async () => {
    setBuildingBackup(true);
    try { await onDownloadBackup(); } finally { setBuildingBackup(false); }
  };

  return (
    <>
      <div className="editorial-note">{t(lang, 'case.export.languageNote')}</div>

      <label className="folio-check-row export-gaps-toggle">
        <input
          type="checkbox"
          checked={includeGapsInExport}
          onChange={(e) => onToggleIncludeGaps(e.target.checked)}
        />
        <span>{t(lang, 'case.export.includeGapsLabel')}</span>
      </label>

      <div className="export-channel is-first">
        <strong>{t(lang, 'case.export.pdfTitle')}</strong>
        <p>{t(lang, 'case.export.pdfHint')}</p>

        <div className="editorial-howto" role="note">
          <strong className="editorial-howto-title">{t(lang, 'case.export.pdfHowToTitle')}</strong>
          <ol className="editorial-howto-list">
            <li>{t(lang, 'case.export.pdfHowToStep1')}</li>
            <li>{t(lang, 'case.export.pdfHowToStep2')}</li>
          </ol>
        </div>

        <button type="button" className="btn-primary btn-full" onClick={onPrintPdf}>
          <IconPrinter size={17} />
          <span>{t(lang, 'case.export.pdfBtn')}</span>
        </button>
      </div>

      <div className="export-channel">
        <strong>{t(lang, 'case.export.htmlTitle')}</strong>
        <p>{t(lang, 'case.export.htmlHint')}</p>
        <button
          type="button"
          className="btn-secondary btn-full"
          disabled={buildingHtml || busy}
          onClick={() => void handleHtmlExport()}
        >
          <IconFileText size={16} />
          <span>{t(lang, buildingHtml ? 'case.export.htmlBuilding' : 'case.export.htmlBtn')}</span>
        </button>
        <p className="export-warning-note">
          <IconUnlock size={15} />
          <span>{t(lang, 'case.export.htmlWarning')}</span>
        </p>
      </div>

      <div className="export-channel">
        <strong>{t(lang, 'case.export.backupTitle')}</strong>
        <p>{t(lang, 'case.export.backupHint')}</p>
        <p className="storage-sub-note">
          <IconShieldCheck size={17} />
          <span>
            {t(lang, persistStatus === 'persisted' ? 'case.storage.persisted' : 'case.storage.bestEffort')}
          </span>
        </p>
        <div className="vault-btn-row">
          <button
            type="button"
            className="btn-secondary"
            disabled={buildingBackup || busy}
            onClick={() => void handleBackupExport()}
          >
            <IconDownload size={16} />
            <span>{t(lang, 'case.export.downloadBtn')}</span>
          </button>
          <BackupRestoreControl
            lang={lang}
            buttonLabelKey="case.export.importBtn"
            busy={busy}
            hasExistingVault
            onRestore={onRestoreBackup}
            onSuccess={() => setRestoredNotice(true)}
          />
        </div>
        {restoredNotice && <p className="vault-success">{t(lang, 'case.vault.restoreSuccess')}</p>}
      </div>
    </>
  );
}
