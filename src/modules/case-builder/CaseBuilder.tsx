import { useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { trackEvent, type TelemetryStepId } from '../../telemetry/beacon';
import { CasePrintSheet } from './CasePrintSheet';
import { CaseWizardHeader } from './CaseWizardHeader';
import { GapCheckBanner } from './GapCheckBanner';
import { analyzeCaseGaps, type WizardStep } from './gapChecker';
import { createEmptyCase, type Incident } from './schema';
import { StepEvidence } from './StepEvidence';
import { StepGrounds } from './StepGrounds';
import { StepIncidents } from './StepIncidents';
import { StepProfile } from './StepProfile';
import { StepReviewExport } from './StepReviewExport';
import { useVaultController } from './useVaultController';
import { VaultLockView } from './VaultLockView';

interface Props {
  lang: Lang;
  onQuickHide: () => void;
}

export function CaseBuilder({ lang, onQuickHide }: Props) {
  const [step, setStep] = useState<WizardStep>(1);
  const viewedStepsRef = useRef(new Set<WizardStep>());
  const vault = useVaultController(onQuickHide, lang);
  const analysis = useMemo(
    () => analyzeCaseGaps(vault.caseData ?? createEmptyCase()),
    [vault.caseData]
  );

  useEffect(() => {
    if (vault.vaultState !== 'unlocked' || !vault.caseData) return;
    if (viewedStepsRef.current.has(step)) return;
    viewedStepsRef.current.add(step);
    trackEvent({ event: 'step_view', module: 'case', step_id: `step_${step}` as TelemetryStepId, lang });
  }, [vault.vaultState, vault.caseData, step, lang]);

  const goStep = (next: WizardStep) => {
    setStep(next);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handlePrintPdf = () => {
    trackEvent({ event: 'case_export', module: 'case', outcome: 'pdf', lang });
    window.print();
  };

  const handleDownloadHtml = async () => {
    trackEvent({ event: 'case_export', module: 'case', outcome: 'html', lang });
    await vault.downloadHtmlDossier(lang, analysis);
  };

  const handleDownloadBackup = async () => {
    trackEvent({ event: 'case_export', module: 'case', outcome: 'backup', lang });
    await vault.downloadBackup();
  };

  if (vault.vaultState === 'loading') {
    return (
      <section className="case-locked">
        <p className="subtitle">{t(lang, 'case.vault.unlocking')}</p>
      </section>
    );
  }

  if (vault.vaultState === 'setup' || vault.vaultState === 'locked' || !vault.caseData) {
    return (
      <VaultLockView
        lang={lang}
        mode={vault.vaultState === 'locked' ? 'locked' : 'setup'}
        busy={vault.busy}
        errorKey={vault.errorKey}
        cryptoSupported={vault.cryptoSupported}
        legacyCount={vault.legacyCount}
        onCreate={vault.createVault}
        onUnlock={vault.unlockVault}
        onRestoreBackup={vault.restoreBackup}
        onWipe={vault.wipeVault}
      />
    );
  }

  const data = vault.caseData;

  const handleIncidentsChange = (incidents: Incident[]) => {
    const validIds = new Set(incidents.map((i) => i.id));
    const attachments = data.attachments.map((att) =>
      att.episodeId && !validIds.has(att.episodeId) ? { ...att, episodeId: undefined } : att
    );
    vault.updateData({ ...data, incidents, attachments });
  };

  return (
    <section className="case-view">
      <div className="no-print">
        <CaseWizardHeader
          lang={lang}
          step={step}
          saving={vault.saving}
          data={data}
          analysis={analysis}
          onSelectStep={goStep}
          onQuickHide={() => { setStep(1); vault.quickHide(); }}
        />

        {step < 5 && <GapCheckBanner lang={lang} analysis={analysis} compact onJumpToStep={goStep} />}

        {step === 1 && (
          <StepProfile lang={lang} profile={data.profile} onChange={(profile) => vault.updateData({ ...data, profile })} />
        )}
        {step === 2 && (
          <StepGrounds lang={lang} grounds={data.grounds} onChange={(grounds) => vault.updateData({ ...data, grounds })} />
        )}
        {step === 3 && (
          <StepIncidents lang={lang} incidents={data.incidents} onChange={handleIncidentsChange} />
        )}
        {step === 4 && (
          <StepEvidence
            lang={lang}
            evidence={data.evidence}
            missingEvidenceReason={data.missingEvidenceReason}
            evidenceNotes={data.evidenceNotes}
            attachments={data.attachments}
            incidents={data.incidents}
            previewUrls={vault.previewUrls}
            onEvidenceChange={(evidence) => vault.updateData({ ...data, evidence })}
            onMissingReasonChange={(missingEvidenceReason) => vault.updateData({ ...data, missingEvidenceReason })}
            onNotesChange={(evidenceNotes) => vault.updateData({ ...data, evidenceNotes })}
            onAddAttachments={vault.addAttachments}
            onUpdateAttachmentMeta={vault.updateAttachmentMeta}
            onRemoveAttachment={vault.removeAttachment}
            onOpenPdfAttachment={vault.openPdfAttachment}
          />
        )}
        {step === 5 && (
          <StepReviewExport
            lang={lang}
            busy={vault.busy}
            persistStatus={vault.persistStatus}
            analysis={analysis}
            onJumpToStep={goStep}
            onPrintPdf={handlePrintPdf}
            onDownloadHtmlDossier={handleDownloadHtml}
            onDownloadBackup={handleDownloadBackup}
            onRestoreBackup={vault.restoreBackup}
            onWipeVault={vault.wipeVault}
          />
        )}

        <div className="wizard-footer-nav">
          {step > 1 ? (
            <button type="button" className="btn-secondary" onClick={() => goStep((step - 1) as WizardStep)}>
              {t(lang, 'case.nav.prev')}
            </button>
          ) : <span />}
          {step < 5 && (
            <button type="button" className="btn-primary" onClick={() => goStep((step + 1) as WizardStep)}>
              {t(lang, 'case.nav.next')}
            </button>
          )}
        </div>
      </div>

      <CasePrintSheet lang={lang} data={data} analysis={analysis} previewUrls={vault.previewUrls} />
    </section>
  );
}
