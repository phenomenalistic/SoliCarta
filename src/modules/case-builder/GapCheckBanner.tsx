import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconAlertTriangle, IconChevronRight, IconShieldCheck } from '../../ui/Icons';
import type { GapAnalysis, WizardStep } from './gapChecker';

interface Props {
  lang: Lang;
  analysis: GapAnalysis;
  onJumpToStep: (step: WizardStep) => void;
}

export function GapCheckBanner({ lang, analysis, onJumpToStep }: Props) {
  const [open, setOpen] = useState(false);
  const { gaps, criticalCount, scorePct } = analysis;
  const isClean = gaps.length === 0;

  return (
    <div className={`gap-banner no-print ${criticalCount > 0 ? 'is-critical' : isClean ? 'is-ok' : 'is-warn'}`}>
      <button
        type="button"
        className="gap-banner-head"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="gap-banner-icon">
          {criticalCount === 0 && isClean ? (
            <IconShieldCheck size={18} />
          ) : (
            <IconAlertTriangle size={18} />
          )}
        </span>
        <span className="gap-banner-summary">
          <strong>
            {t(lang, criticalCount === 0 ? 'case.gap.bannerOk' : 'case.gap.bannerIssues')}
          </strong>
          <span>
            {t(lang, 'case.gap.readiness')}: {scorePct}%
            {gaps.length > 0 ? ` · ${gaps.length}` : ''}
          </span>
        </span>
        <IconChevronRight
          size={18}
          className={`gap-chevron ${open ? 'is-open' : ''}`.trim()}
        />
      </button>

      {open && gaps.length > 0 && (
        <ul className="gap-list">
          {gaps.map((gap) => (
            <li key={gap.code} className={`gap-item gap-${gap.severity}`}>
              <div className="gap-item-copy">
                <span className={`gap-pill pill-${gap.severity}`}>
                  {t(lang, gap.severity === 'critical' ? 'case.gap.criticalBadge' : 'case.gap.warningBadge')}
                </span>
                <strong>{t(lang, gap.titleKey)}</strong>
                <p>{t(lang, gap.hintKey)}</p>
              </div>
              <button
                type="button"
                className="gap-fix-btn"
                onClick={() => {
                  setOpen(false);
                  onJumpToStep(gap.step);
                }}
              >
                {t(lang, 'case.gap.fixAction')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
