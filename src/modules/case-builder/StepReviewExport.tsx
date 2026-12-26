import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { CaseExportCard } from './CaseExportCard';
import { CaseFeedbackCard } from './CaseFeedbackCard';
import { GapCheckBanner } from './GapCheckBanner';
import type { GapAnalysis, WizardStep } from './gapChecker';
import type { EncryptedEnvelope } from './schema';
import type { PersistStatus } from './storage';
import type { RestoreResult } from './useVaultController';

interface Props {
  lang: Lang;
  busy: boolean;
  persistStatus: PersistStatus;
  analysis: GapAnalysis;
  onJumpToStep: (step: WizardStep) => void;
  onPrintPdf: () => void;
  onDownloadHtmlDossier: () => Promise<void>;
  onDownloadBackup: () => Promise<void>;
  onRestoreBackup: (envelope: EncryptedEnvelope, pin: string) => Promise<RestoreResult>;
  onWipeVault: () => Promise<void>;
}

export function StepReviewExport({
  lang,
  busy,
  persistStatus,
  analysis,
  onJumpToStep,
  onPrintPdf,
  onDownloadHtmlDossier,
  onDownloadBackup,
  onRestoreBackup,
  onWipeVault
}: Props) {
  return (
    <div className="case-step-stack">
      <div className="case-step-card">
        <h2 className="case-step-title">{t(lang, 'case.review.title')}</h2>
        <p className="case-step-hint">{t(lang, 'case.review.hint')}</p>
        <GapCheckBanner
          lang={lang}
          analysis={analysis}
          defaultOpen={analysis.gaps.length > 0}
          onJumpToStep={onJumpToStep}
        />
      </div>

      <CaseExportCard
        lang={lang}
        busy={busy}
        persistStatus={persistStatus}
        onPrintPdf={onPrintPdf}
        onDownloadHtmlDossier={onDownloadHtmlDossier}
        onDownloadBackup={onDownloadBackup}
        onRestoreBackup={onRestoreBackup}
        onWipeVault={onWipeVault}
      />

      <CaseFeedbackCard lang={lang} />
    </div>
  );
}
