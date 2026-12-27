import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconArrowRight } from '../../ui/Icons';
import { BackupRestoreControl } from './BackupRestoreControl';
import type { EncryptedEnvelope } from './schema';
import type { RestoreResult } from './useVaultController';

interface Props {
  lang: Lang;
  busy: boolean;
  legacyCount: number;
  onStartNew: () => void;
  onRestoreBackup: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
}

const TRUST_ROWS = [
  { num: '01', key: 'case.welcome.trust1' },
  { num: '02', key: 'case.welcome.trust2' },
  { num: '03', key: 'case.welcome.trust3' },
  { num: '04', key: 'case.welcome.trust4' }
] as const;

export function StartWelcomeView({
  lang,
  busy,
  legacyCount,
  onStartNew,
  onRestoreBackup
}: Props) {
  const [showRestore, setShowRestore] = useState(false);

  return (
    <section className="welcome-view">
      <div className="welcome-hero">
        <h1 className="welcome-title">
          <span className="welcome-title-muted">{t(lang, 'case.welcome.titleLine1')}</span>
          <span>{t(lang, 'case.welcome.titleLine2')}</span>
        </h1>
        <p className="welcome-subtitle">{t(lang, 'case.welcome.subtitle')}</p>
      </div>

      <div className="welcome-trust-band">
        <ol className="welcome-trust-list">
          {TRUST_ROWS.map((row) => (
            <li key={row.num} className="welcome-trust-row">
              <span className="welcome-trust-index">{row.num}</span>
              <span className="welcome-trust-text">{t(lang, row.key)}</span>
            </li>
          ))}
        </ol>
      </div>

      {legacyCount > 0 && (
        <p className="vault-notice">{t(lang, 'case.vault.legacyNotice')}</p>
      )}

      <div className="welcome-actions">
        <button type="button" className="btn-primary btn-full" disabled={busy} onClick={onStartNew}>
          <span>{t(lang, 'case.welcome.startBtn')}</span>
          <IconArrowRight size={17} />
        </button>

        <button
          type="button"
          className="welcome-backup-link"
          aria-expanded={showRestore}
          onClick={() => setShowRestore((v) => !v)}
        >
          {t(lang, 'case.welcome.haveBackupLink')}
        </button>

        {showRestore && (
          <div className="welcome-restore-box">
            <BackupRestoreControl
              lang={lang}
              buttonLabelKey="case.vault.restoreBtn"
              busy={busy}
              onRestore={onRestoreBackup}
            />
          </div>
        )}
      </div>
    </section>
  );
}
