import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconAlertTriangle, IconCheck, IconEyeOff } from '../../ui/Icons';
import { LangMenu } from '../../ui/LangMenu';
import { getSectionCompletion, type GapAnalysis, type WizardStep } from './gapChecker';
import type { OarCaseData } from './schema';

const STEPS: WizardStep[] = [1, 2, 3, 4, 5];

interface HeaderProps {
  lang: Lang;
  step: WizardStep;
  data: OarCaseData;
  analysis: GapAnalysis;
  saving: boolean;
  saveError: boolean;
  onRetrySave: () => void;
  onSelectLang: (next: Lang) => void;
  onSelectStep: (step: WizardStep) => void;
  onQuickHide: () => void;
}

export function CaseWizardHeader({
  lang,
  step,
  data,
  analysis,
  saving,
  saveError,
  onRetrySave,
  onSelectLang,
  onSelectStep,
  onQuickHide
}: HeaderProps) {
  const completion = getSectionCompletion(data, analysis.criticalCount);

  return (
    <header className="wizard-sticky-bar">
      <div className="wizard-row1">
        <div className="wizard-row1-inner">
          <div className="wizard-brand-cluster">
            <span className="wizard-brand-quiet">{t(lang, 'brand.name')}</span>
            <span className="wizard-sep" aria-hidden="true">·</span>
            {saveError && !saving ? (
              <div className="wizard-save-error-wrap" role="alert">
                <span className="wizard-save-status is-error">
                  <IconAlertTriangle size={14} />
                  <span>{t(lang, 'case.saveErrorShort')}</span>
                </span>
                <button type="button" className="wizard-retry-btn" onClick={onRetrySave}>
                  {t(lang, 'case.retrySave')}
                </button>
              </div>
            ) : (
              <span className="wizard-save-status" role="status" aria-live="polite">
                <span
                  className={`wizard-save-dot ${saving ? 'is-saving' : ''}`.trim()}
                  aria-hidden="true"
                />
                <span>{saving ? t(lang, 'case.saving') : t(lang, 'case.savedShort')}</span>
              </span>
            )}
          </div>

          <div className="wizard-top-actions">
            <LangMenu lang={lang} onSelect={onSelectLang} />
            <button type="button" className="btn-hide" onClick={onQuickHide}>
              <IconEyeOff size={15} />
              <span>{t(lang, 'case.quickHide')}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="wizard-row2">
        <div className="wizard-progress-track" aria-hidden="true">
          <div className="wizard-progress-fill" style={{ inlineSize: `${analysis.scorePct}%` }} />
        </div>

        <div className="wizard-row2-inner">
          <nav className="wizard-tabs" aria-label={t(lang, 'case.title')}>
            {STEPS.map((s) => {
              const active = s === step;
              const done = completion[s - 1];
              const label = t(lang, `case.steps.${s}`);
              return (
                <button
                  key={s}
                  type="button"
                  className={`wizard-tab-btn ${active ? 'is-active' : ''}`.trim()}
                  aria-current={active ? 'step' : undefined}
                  aria-label={`${s}. ${label}`}
                  onClick={() => onSelectStep(s)}
                >
                  <span className="wizard-tab-num">{s}</span>
                  <span className="wizard-tab-label">{label}</span>
                  {done && (
                    <span className="wizard-tab-done" aria-hidden="true">
                      <IconCheck size={12} />
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            className="metric-stipple wizard-readiness-btn"
            aria-label={`${t(lang, 'case.gap.filledSectionsLabel')}: ${analysis.filledSections} / ${analysis.totalSections}`}
            onClick={() => onSelectStep(5)}
          >
            <span>{`${analysis.filledSections} / ${analysis.totalSections}`}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
