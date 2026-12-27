import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconAlertTriangle } from '../../ui/Icons';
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
        <strong>{t(lang, 'case.sogiesc.title')}</strong>
      </div>
      <div className="editorial-note">{t(lang, 'case.sogiesc.note')}</div>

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

export function SogiescRemovePrompt({
  lang,
  onClearAndRemove,
  onKeepInVault,
  onCancel
}: {
  lang: Lang;
  onClearAndRemove: () => void;
  onKeepInVault: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="sogiesc-remove-prompt" role="alert">
      <div className="editorial-danger-title">
        <IconAlertTriangle size={16} />
        <span>{t(lang, 'case.sogiesc.removePromptTitle')}</span>
      </div>
      <div className="sogiesc-remove-actions">
        <button type="button" className="btn-danger-solid" onClick={onClearAndRemove}>
          {t(lang, 'case.sogiesc.removeAndClear')}
        </button>
        <button type="button" className="btn-secondary" onClick={onKeepInVault}>
          {t(lang, 'case.sogiesc.removeKeepVault')}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          {t(lang, 'case.vault.cancelBtn')}
        </button>
      </div>
    </div>
  );
}
