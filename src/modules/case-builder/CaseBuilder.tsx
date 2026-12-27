import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { trackEvent, type TelemetryStepId } from '../../telemetry/beacon';
import { IconArrowLeft, IconArrowRight } from '../../ui/Icons';
import { CasePrintSheet } from './CasePrintSheet';
import { CaseStepContent } from './CaseStepContent';
import { CaseWizardHeader } from './CaseWizardHeader';
import { analyzeCaseGaps, type WizardStep } from './gapChecker';
import { createEmptyCase } from './schema';
import { useStepNavigation } from './useStepNavigation';
import { useVaultController } from './useVaultController';
import { VaultLockView } from './VaultLockView';

interface Props {
  lang: Lang;
  onSelectLang: (next: Lang) => void;
  onQuickHide: () => void;
  onUnlockedChange?: (unlocked: boolean) => void;
}

export function CaseBuilder({ lang, onSelectLang, onQuickHide, onUnlockedChange }: Props) {
  const [printReady, setPrintReady] = useState(false);
  const [includeGapsInExport, setIncludeGapsInExport] = useState(false);
  const viewedStepsRef = useRef(new Set<WizardStep>());
  const vault = useVaultController(onQuickHide, lang);
  const flushSave = useCallback(() => { void vault.flushSave(); }, [vault.flushSave]);
  const { step, navDir, goStep, resetStep } = useStepNavigation(flushSave);
  const deferredData = useDeferredValue(vault.caseData);
  const analysis = useMemo(() => analyzeCaseGaps(deferredData ?? createEmptyCase()), [deferredData]);
  const isUnlocked = vault.vaultState === 'unlocked' && Boolean(vault.caseData);

  useEffect(() => { onUnlockedChange?.(isUnlocked); }, [isUnlocked, onUnlockedChange]);

  useEffect(() => {
    const onBeforePrint = () => setPrintReady(true);
    window.addEventListener('beforeprint', onBeforePrint);
    return () => window.removeEventListener('beforeprint', onBeforePrint);
  }, []);

  useEffect(() => {
    if (!isUnlocked || viewedStepsRef.current.has(step)) return;
    viewedStepsRef.current.add(step);
    trackEvent({ event: 'step_view', module: 'case', step_id: `step_${step}` as TelemetryStepId, lang });
  }, [isUnlocked, step, lang]);

  const handlePrintPdf = () => {
    void vault.flushSave();
    trackEvent({ event: 'case_export', module: 'case', outcome: 'pdf', lang });
    if (step === 5 || printReady) {
      window.print();
      return;
    }
    setPrintReady(true);
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  };

  const handleDownloadHtml = async () => {
    trackEvent({ event: 'case_export', module: 'case', outcome: 'html', lang });
    await vault.downloadHtmlDossier(lang, analysis, includeGapsInExport);
  };

  const handleDownloadBackup = async () => {
    trackEvent({ event: 'case_export', module: 'case', outcome: 'backup', lang });
    await vault.downloadBackup();
  };

  if (vault.vaultState === 'loading') {
    return (
      <section className="vault-view">
        <p className="subtitle">{t(lang, 'case.vault.unlocking')}</p>
      </section>
    );
  }

  if (
    vault.vaultState === 'setup' ||
    vault.vaultState === 'locked' ||
    vault.vaultState === 'storage_error' ||
    !vault.caseData
  ) {
    const lockMode =
      vault.vaultState === 'storage_error'
        ? 'storage_error'
        : vault.vaultState === 'locked'
          ? 'locked'
          : 'setup';
    return (
      <VaultLockView
        lang={lang}
        mode={lockMode}
        busy={vault.busy}
        errorKey={vault.errorKey}
        cryptoSupported={vault.cryptoSupported}
        legacyCount={vault.legacyCount}
        onCreate={vault.createVault}
        onUnlock={vault.unlockVault}
        onRestoreBackup={vault.restoreBackup}
        onWipe={vault.wipeVault}
        onRetryLoad={() => void vault.reloadVault()}
      />
    );
  }

  const data = vault.caseData;
  const prevStep = step > 1 ? ((step - 1) as WizardStep) : null;
  const nextStep = step < 5 ? ((step + 1) as WizardStep) : null;
  const animClass = navDir === 'forward' ? 'step-enter-forward' : navDir === 'back' ? 'step-enter-back' : '';

  return (
    <section className="case-view">
      <div className="no-print">
        <CaseWizardHeader
          lang={lang}
          step={step}
          data={data}
          analysis={analysis}
          saving={vault.saving}
          saveError={vault.saveError}
          onRetrySave={() => void vault.retrySave()}
          onSelectLang={onSelectLang}
          onSelectStep={(next) => goStep(next)}
          onQuickHide={() => { resetStep(); vault.quickHide(); }}
        />

        <div className="wizard-sheet">
          <div key={step} className={animClass ? `wizard-step-pane ${animClass}` : 'wizard-step-pane'}>
            <CaseStepContent
              lang={lang}
              step={step}
              data={data}
              analysis={analysis}
              busy={vault.busy}
              persistStatus={vault.persistStatus}
              previewUrls={vault.previewUrls}
              includeGapsInExport={includeGapsInExport}
              onToggleIncludeGaps={setIncludeGapsInExport}
              onUpdateData={vault.updateData}
              onJumpToStep={goStep}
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
          </div>

          <nav className="wizard-footer-nav" aria-label={t(lang, 'case.title')}>
            {prevStep && (
              <button
                type="button"
                className="btn-secondary wizard-prev-btn"
                onClick={() => goStep(prevStep)}
              >
                <IconArrowLeft size={16} />
                <span>{t(lang, `case.steps.${prevStep}`)}</span>
              </button>
            )}
            {nextStep && (
              <button
                type="button"
                className="btn-primary wizard-next-btn"
                onClick={() => goStep(nextStep)}
              >
                <span>{`${t(lang, 'case.nav.next')}: ${t(lang, `case.steps.${nextStep}`)}`}</span>
                <IconArrowRight size={16} />
              </button>
            )}
          </nav>
        </div>
      </div>

      {(step === 5 || printReady) && (
        <CasePrintSheet
          lang={lang}
          data={deferredData ?? data}
          analysis={analysis}
          previewUrls={vault.previewUrls}
          includeGaps={includeGapsInExport}
        />
      )}
    </section>
  );
}
