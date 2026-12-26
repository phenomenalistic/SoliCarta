import { useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { trackEvent, type TelemetryStepId } from '../../telemetry/beacon';
import { IconCheck, IconEyeOff, IconLock } from '../../ui/Icons';
import { CasePrintSheet } from './CasePrintSheet';
import { GapCheckBanner } from './GapCheckBanner';
import { analyzeCaseGaps, type WizardStep } from './gapChecker';
import { createEmptyCase, type Incident, type OarCaseData } from './schema';
import { StepEvidenceExport } from './StepEvidenceExport';
import { StepGrounds } from './StepGrounds';
import { StepIncidents } from './StepIncidents';
import { StepProfile } from './StepProfile';
import { useVaultController } from './useVaultController';
import { VaultLockView } from './VaultLockView';

interface Props {
  lang: Lang;
  onQuickHide: () => void;
}

const STEPS: WizardStep[] = [1, 2, 3, 4];

function isStepComplete(step: WizardStep, data: OarCaseData): boolean {
  if (step === 1) return Boolean(data.profile.nationality.trim());
  if (step === 2) return data.grounds.categories.length > 0 && Boolean(data.grounds.stateProtectionTried);
  if (step === 3) return data.incidents.length > 0;
  return Object.values(data.evidence).some((v) => v === 'have') || data.attachments.length > 0;
}

export function CaseBuilder({ lang, onQuickHide }: Props) {
  const [step, setStep] = useState<WizardStep>(1);
  const viewedStepsRef = useRef(new Set<WizardStep>());
  const vault = useVaultController(onQuickHide, lang);
  const analysis = useMemo(() => analyzeCaseGaps(vault.caseData ?? createEmptyCase()), [vault.caseData]);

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
        <div className="case-top">
          <span className="privacy-note">
            <IconLock size={14} />
            <span>{vault.saving ? t(lang, 'case.saving') : t(lang, 'case.privacyBadge')}</span>
          </span>
          <button type="button" className="btn-hide" onClick={() => { setStep(1); vault.quickHide(); }}>
            <IconEyeOff size={16} />
            <span>{t(lang, 'case.quickHide')}</span>
          </button>
        </div>

        <nav className="wizard-steps" aria-label={t(lang, 'case.title')}>
          {STEPS.map((s) => {
            const done = isStepComplete(s, data);
            return (
              <button
                key={s}
                type="button"
                className={`wizard-step-btn ${step === s ? 'is-active' : ''} ${done ? 'is-done' : ''}`.trim()}
                aria-current={step === s ? 'step' : undefined}
                onClick={() => goStep(s)}
              >
                {done && step !== s && (
                  <span className="step-check-done" aria-hidden="true"><IconCheck size={12} /></span>
                )}
                <span>{t(lang, `case.steps.${s}`)}</span>
              </button>
            );
          })}
        </nav>

        <div className="case-progress-track" aria-hidden="true">
          <div className="case-progress-fill" style={{ inlineSize: `${(step / 4) * 100}%` }} />
        </div>

        {step < 4 && <GapCheckBanner lang={lang} analysis={analysis} compact onJumpToStep={goStep} />}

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
          <>
            <GapCheckBanner lang={lang} analysis={analysis} onJumpToStep={goStep} />
            <StepEvidenceExport
              lang={lang}
              busy={vault.busy}
              persistStatus={vault.persistStatus}
              evidence={data.evidence}
              evidenceNotes={data.evidenceNotes}
              attachments={data.attachments}
              incidents={data.incidents}
              previewUrls={vault.previewUrls}
              onEvidenceChange={(evidence) => vault.updateData({ ...data, evidence })}
              onNotesChange={(evidenceNotes) => vault.updateData({ ...data, evidenceNotes })}
              onAddAttachments={vault.addAttachments}
              onUpdateAttachmentMeta={vault.updateAttachmentMeta}
              onRemoveAttachment={vault.removeAttachment}
              onOpenPdfAttachment={vault.openPdfAttachment}
              onPrintPdf={handlePrintPdf}
              onDownloadHtmlDossier={handleDownloadHtml}
              onDownloadBackup={handleDownloadBackup}
              onRestoreBackup={vault.restoreBackup}
              onWipeVault={vault.wipeVault}
            />
          </>
        )}

        <div className="wizard-footer-nav">
          {step > 1 ? (
            <button type="button" className="btn-secondary" onClick={() => goStep((step - 1) as WizardStep)}>
              {t(lang, 'case.nav.prev')}
            </button>
          ) : <span />}
          {step < 4 && (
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
