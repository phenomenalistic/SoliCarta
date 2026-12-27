import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconArrowRight, IconChevronDown, IconShieldCheck } from '../../ui/Icons';
import type { GapAnalysis, WizardStep } from './gapChecker';

type GapItem = GapAnalysis['gaps'][number];

interface Props {
  lang: Lang;
  analysis: GapAnalysis;
  compact?: boolean;
  defaultOpen?: boolean;
  onJumpToStep: (step: WizardStep) => void;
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

export function GapCheckBanner({
  lang,
  analysis,
  compact = false,
  defaultOpen = false,
  onJumpToStep
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const { gaps, criticalCount, filledSections, totalSections, scorePct } = analysis;
  const isClean = gaps.length === 0;
  const sectionsText = t(lang, 'case.gap.sectionsProgress')
    .replace('{filled}', String(filledSections))
    .replace('{total}', String(totalSections));
  const remainingText = t(lang, 'case.gap.remainingCount').replace('{count}', String(gaps.length));

  if (compact) {
    return (
      <div className={`gap-compact ${isClean ? 'is-clean' : 'is-ochre'} no-print`}>
        <button
          type="button"
          className="gap-compact-head"
          aria-expanded={open}
          disabled={isClean}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="gap-compact-text tabular-nums">
            {isClean ? (
              <>
                <IconShieldCheck size={15} />
                <span>{`${sectionsText} · ${t(lang, 'case.gap.bannerOk')}`}</span>
              </>
            ) : (
              <span>{`${sectionsText} · ${remainingText}`}</span>
            )}
          </span>
          {!isClean && (
            <IconChevronDown size={15} className={`gap-caret ${open ? 'is-open' : ''}`.trim()} />
          )}
        </button>

        {open && !isClean && (
          <ul className="gap-list">
            {gaps.map((gap) => (
              <GapCardRow
                key={gap.code}
                lang={lang}
                gap={gap}
                onFix={() => { setOpen(false); onJumpToStep(gap.step); }}
              />
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="gap-full no-print">
      <div className="gap-full-head">
        <div className="gap-full-metric">
          <span className="gap-full-pct tabular-nums">{`${filledSections}/${totalSections}`}</span>
          <div className="gap-full-labels">
            <span className="gap-full-caption">{t(lang, 'case.gap.filledLabel')}</span>
            <strong>
              {t(lang, criticalCount === 0 ? 'case.gap.bannerOk' : 'case.gap.bannerIssues')}
            </strong>
          </div>
        </div>
        <div className="folio-progress-track" aria-hidden="true">
          <div className="folio-progress-fill" style={{ inlineSize: `${scorePct}%` }} />
        </div>
      </div>

      {!isClean && (
        <ul className="gap-list gap-list-ochre">
          {gaps.map((gap) => (
            <GapCardRow key={gap.code} lang={lang} gap={gap} onFix={() => onJumpToStep(gap.step)} />
          ))}
        </ul>
      )}
    </div>
  );
}
