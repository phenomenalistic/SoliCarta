import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconCheck, IconEyeOff, IconLock } from '../../ui/Icons';
import type { GapAnalysis, WizardStep } from './gapChecker';
import type { OarCaseData } from './schema';

interface Props {
  lang: Lang;
  step: WizardStep;
  saving: boolean;
  data: OarCaseData;
  analysis: GapAnalysis;
  onSelectStep: (step: WizardStep) => void;
  onQuickHide: () => void;
}

const STEPS: WizardStep[] = [1, 2, 3, 4, 5];

function isStepComplete(step: WizardStep, data: OarCaseData, analysis: GapAnalysis): boolean {
  if (step === 1) return Boolean(data.profile.nationality.trim());
  if (step === 2) {
    return (
      data.grounds.categories.length > 0 &&
      Boolean(data.grounds.stateProtectionTried) &&
      data.grounds.returnFearDetails.trim().length >= 15
    );
  }
  if (step === 3) return data.incidents.length > 0;
  if (step === 4) {
    return (
      Object.values(data.evidence).some((v) => v === 'have') ||
      data.attachments.length > 0 ||
      data.missingEvidenceReason.trim().length >= 15
    );
  }
  return analysis.criticalCount === 0;
}

export function CaseWizardHeader({
  lang,
  step,
  saving,
  data,
  analysis,
  onSelectStep,
  onQuickHide
}: Props) {
  return (
    <>
      <div className="case-top">
        <span className="privacy-note">
          <IconLock size={14} />
          <span>{saving ? t(lang, 'case.saving') : t(lang, 'case.privacyBadge')}</span>
        </span>
        <button type="button" className="btn-hide" onClick={onQuickHide}>
          <IconEyeOff size={16} />
          <span>{t(lang, 'case.quickHide')}</span>
        </button>
      </div>

      <nav className="wizard-steps" aria-label={t(lang, 'case.title')}>
        {STEPS.map((s) => {
          const done = isStepComplete(s, data, analysis);
          return (
            <button
              key={s}
              type="button"
              className={`wizard-step-btn ${step === s ? 'is-active' : ''} ${done ? 'is-done' : ''}`.trim()}
              aria-current={step === s ? 'step' : undefined}
              onClick={() => onSelectStep(s)}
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
        <div className="case-progress-fill" style={{ inlineSize: `${(step / 5) * 100}%` }} />
      </div>
    </>
  );
}
