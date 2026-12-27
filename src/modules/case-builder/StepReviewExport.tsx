import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { CaseExportCard } from './CaseExportCard';
import { CaseFeedbackCard } from './CaseFeedbackCard';
import { EditorialSection } from './EditorialSection';
import { GapCheckBanner } from './GapCheckBanner';
import type { GapAnalysis, WizardStep } from './gapChecker';
import type { DocStatus, EncryptedEnvelope } from './schema';
import type { PersistStatus } from './storage';
import type { RestoreResult } from './useVaultController';
import { WipeConfirmControl } from './WipeConfirmControl';

interface Props {
  lang: Lang;
  busy: boolean;
  persistStatus: PersistStatus;
  analysis: GapAnalysis;
  docStatus: DocStatus;
  oarCaseNumber: string;
  incidentsCount: number;
  attachmentsCount: number;
  includeGapsInExport: boolean;
  onToggleIncludeGaps: (next: boolean) => void;
  onJumpToStep: (step: WizardStep, fieldId?: string) => void;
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
  docStatus,
  oarCaseNumber,
  incidentsCount,
  attachmentsCount,
  includeGapsInExport,
  onToggleIncludeGaps,
  onJumpToStep,
  onPrintPdf,
  onDownloadHtmlDossier,
  onDownloadBackup,
  onRestoreBackup,
  onWipeVault
}: Props) {
  return (
    <div>
      <header className="ed-step-header">
        <h1 className="ed-step-title">{t(lang, 'case.review.title')}</h1>
        <p className="ed-step-sub">{t(lang, 'case.review.hint')}</p>
      </header>

      <EditorialSection title={t(lang, 'case.review.secReadiness')} first>
        <GapCheckBanner lang={lang} analysis={analysis} onJumpToStep={onJumpToStep} />
      </EditorialSection>

      <EditorialSection title={t(lang, 'case.review.secPassport')}>
        <section className="case-passport" aria-label={t(lang, 'case.passport.header')}>
          <div className="passport-head-row">
            <span className="passport-microhead">{t(lang, 'case.passport.header')}</span>
            <span className="metric-stipple">
              {oarCaseNumber.trim() ? `EXPEDIENTE OAR · ${oarCaseNumber.trim()}` : 'EXPEDIENTE OAR'}
            </span>
          </div>
          <dl className="passport-rows">
            <div className="passport-row">
              <dt>{t(lang, 'case.passport.status')}</dt>
              <dd>
                <span className="metric-stipple">{t(lang, `case.doc.${docStatus}`)}</span>
              </dd>
            </div>
            <div className="passport-row">
              <dt>{t(lang, 'case.passport.episodes')}</dt>
              <dd>
                <span className="metric-stipple">{String(incidentsCount).padStart(2, '0')}</span>
              </dd>
            </div>
            <div className="passport-row">
              <dt>{t(lang, 'case.passport.files')}</dt>
              <dd>
                <span className="metric-stipple">{String(attachmentsCount).padStart(2, '0')}</span>
              </dd>
            </div>
            <div className="passport-row">
              <dt>{t(lang, 'case.passport.readiness')}</dt>
              <dd>
                <span className="metric-stipple">{`${analysis.filledSections} / ${analysis.totalSections}`}</span>
              </dd>
            </div>
          </dl>
        </section>
      </EditorialSection>

      <EditorialSection title={t(lang, 'case.review.secExport')}>
        <CaseExportCard
          lang={lang}
          busy={busy}
          persistStatus={persistStatus}
          includeGapsInExport={includeGapsInExport}
          onToggleIncludeGaps={onToggleIncludeGaps}
          onPrintPdf={onPrintPdf}
          onDownloadHtmlDossier={onDownloadHtmlDossier}
          onDownloadBackup={onDownloadBackup}
          onRestoreBackup={onRestoreBackup}
        />
      </EditorialSection>

      <EditorialSection title={t(lang, 'case.review.secFeedbackData')}>
        <CaseFeedbackCard lang={lang} />

        <div className="step5-danger-zone">
          <h3 className="step5-danger-title">{t(lang, 'case.export.wipeTitle')}</h3>
          <WipeConfirmControl
            lang={lang}
            triggerLabelKey="case.export.wipeBtn"
            disabled={busy}
            onConfirm={onWipeVault}
          />
        </div>
      </EditorialSection>
    </div>
  );
}
