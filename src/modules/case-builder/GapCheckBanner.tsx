import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconArrowRight, IconShieldCheck } from '../../ui/Icons';
import type { GapAnalysis, WizardStep } from './gapChecker';

type GapItem = GapAnalysis['gaps'][number];

interface Props {
  lang: Lang;
  analysis: GapAnalysis;
  onJumpToStep: (step: WizardStep, fieldId?: string) => void;
}

function GapCardRow({ lang, gap, onFix }: { lang: Lang; gap: GapItem; onFix: () => void }) {
  return (
    <li className="gap-item">
      <div className="gap-item-top">
        <span className={`gap-badge badge-${gap.severity}`}>
          {t(lang, gap.severity === 'critical' ? 'case.gap.criticalBadge' : 'case.gap.warningBadge')}
        </span>
        <button type="button" className="gap-fix-btn" onClick={onFix}>
          <span>{t(lang, 'case.gap.fixAction')}</span>
          <IconArrowRight size={14} />
        </button>
      </div>
      <div className="gap-item-copy">
        <strong>{t(lang, gap.titleKey)}</strong>
        <p>{t(lang, gap.hintKey)}</p>
      </div>
    </li>
  );
}

export function GapCheckBanner({ lang, analysis, onJumpToStep }: Props) {
  const { gaps, criticalCount, filledSections, totalSections } = analysis;
  const isClean = gaps.length === 0;

  return (
    <>
      <div className="gap-kpi-grid">
        <div className="metric-stipple gap-kpi-box">
          <span className="gap-kpi-val">{`${filledSections} / ${totalSections}`}</span>
          <span className="gap-kpi-label">{t(lang, 'case.gap.filledSectionsLabel')}</span>
        </div>
        <div className="metric-stipple gap-kpi-box">
          <span className="gap-kpi-val">{gaps.length}</span>
          <span className="gap-kpi-label">{t(lang, 'case.gap.gapsLabel')}</span>
        </div>
      </div>

      <div className={`gap-status-bar ${criticalCount === 0 ? 'is-clean' : ''}`.trim()}>
        {criticalCount === 0 && <IconShieldCheck size={18} />}
        <span>{t(lang, criticalCount === 0 ? 'case.gap.bannerOk' : 'case.gap.bannerIssues')}</span>
      </div>

      {!isClean && (
        <ul className="gap-list">
          {gaps.map((gap) => (
            <GapCardRow
              key={gap.code}
              lang={lang}
              gap={gap}
              onFix={() => onJumpToStep(gap.step, gap.fieldId)}
            />
          ))}
        </ul>
      )}
    </>
  );
}
