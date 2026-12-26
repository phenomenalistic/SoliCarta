import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconCheck, IconEyeOff } from '../../ui/Icons';
import { LangMenu } from '../../ui/LangMenu';
import type { GapAnalysis, WizardStep } from './gapChecker';
import type { OarCaseData } from './schema';

const STEPS: WizardStep[] = [1, 2, 3, 4, 5];

function stripStepNumber(label: string): string {
  return label.replace(/^\d+\.\s*/, '');
}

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

interface HeaderProps {
  lang: Lang;
  step: WizardStep;
  saving: boolean;
  onSelectLang: (next: Lang) => void;
  onSelectStep: (step: WizardStep) => void;
  onQuickHide: () => void;
}

export function CaseWizardHeader({
  lang,
  step,
  saving,
  onSelectLang,
  onSelectStep,
  onQuickHide
}: HeaderProps) {
  const stepTitle = stripStepNumber(t(lang, `case.steps.${step}`));

  return (
    <div className="wizard-sticky-bar">
      <div className="wizard-sticky-inner">
        <div className="wizard-top-row">
          <span className="wizard-save-status" role="status" aria-live="polite">
            <span className={`wizard-save-dot ${saving ? 'is-saving' : ''}`.trim()} aria-hidden="true" />
            <span>{saving ? t(lang, 'case.saving') : t(lang, 'case.savedShort')}</span>
          </span>
          <div className="wizard-top-actions">
            <LangMenu lang={lang} onSelect={onSelectLang} />
            <button type="button" className="btn-hide" onClick={onQuickHide}>
              <IconEyeOff size={15} />
              <span>{t(lang, 'case.quickHide')}</span>
            </button>
          </div>
        </div>

        <nav className="wizard-mobile-stepper" aria-label={t(lang, 'case.title')}>
          <div className="stepper-bars">
            {STEPS.map((s) => (
              <button
                key={s}
                type="button"
                className={`stepper-bar-btn ${s <= step ? 'is-filled' : ''} ${s === step ? 'is-current' : ''}`.trim()}
                aria-current={s === step ? 'step' : undefined}
                aria-label={t(lang, `case.steps.${s}`)}
                onClick={() => onSelectStep(s)}
              >
                <span className="stepper-bar-line" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="stepper-caption">
            <span className="stepper-counter">{`0${step} / 05`}</span>
            <span aria-hidden="true">·</span>
            <span className="stepper-name">{stepTitle}</span>
          </div>
        </nav>
      </div>
    </div>
  );
}

interface SidebarProps {
  lang: Lang;
  step: WizardStep;
  data: OarCaseData;
  analysis: GapAnalysis;
  onSelectStep: (step: WizardStep) => void;
}

export function CaseWizardSidebar({ lang, step, data, analysis, onSelectStep }: SidebarProps) {
  return (
    <aside className="wizard-sidebar" aria-label={t(lang, 'case.title')}>
      <nav className="sidebar-nav">
        {STEPS.map((s) => {
          const active = s === step;
          const done = isStepComplete(s, data, analysis);
          return (
            <button
              key={s}
              type="button"
              className={`sidebar-step-btn ${active ? 'is-active' : ''}`.trim()}
              aria-current={active ? 'step' : undefined}
              onClick={() => onSelectStep(s)}
            >
              <span className="sidebar-step-num">{`0${s}`}</span>
              <span className="sidebar-step-label">{stripStepNumber(t(lang, `case.steps.${s}`))}</span>
              {done && !active && (
                <span className="sidebar-step-done" aria-hidden="true">
                  <IconCheck size={14} />
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-readiness">
        <div className="sidebar-readiness-row">
          <span>{t(lang, 'case.gap.readiness')}</span>
          <strong className="tabular-nums">{analysis.scorePct}%</strong>
        </div>
        <div className="folio-progress-track" aria-hidden="true">
          <div className="folio-progress-fill" style={{ inlineSize: `${analysis.scorePct}%` }} />
        </div>
      </div>
    </aside>
  );
}
