import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconInfo } from '../../ui/Icons';
import type { CaseGrounds } from './schema';

interface Props {
  lang: Lang;
  grounds: CaseGrounds;
  onChange: (next: CaseGrounds) => void;
}

export function SogiescSection({ lang, grounds, onChange }: Props) {
  return (
    <div className="sogiesc-section">
      <div className="sogiesc-head">
        <IconInfo size={16} />
        <strong>{t(lang, 'case.sogiesc.title')}</strong>
      </div>
      <p className="sogiesc-note">{t(lang, 'case.sogiesc.note')}</p>

      <label className="case-field">
        <span>{t(lang, 'case.sogiesc.trajectory')}</span>
        <textarea
          rows={3}
          value={grounds.sogiescTrajectory}
          onChange={(e) => onChange({ ...grounds, sogiescTrajectory: e.target.value })}
          placeholder={t(lang, 'case.sogiesc.trajectoryPh')}
        />
      </label>

      <label className="case-field">
        <span>{t(lang, 'case.sogiesc.delayedDisclosure')}</span>
        <textarea
          rows={3}
          value={grounds.delayedDisclosureReason}
          onChange={(e) => onChange({ ...grounds, delayedDisclosureReason: e.target.value })}
          placeholder={t(lang, 'case.sogiesc.delayedDisclosurePh')}
        />
      </label>
    </div>
  );
}
