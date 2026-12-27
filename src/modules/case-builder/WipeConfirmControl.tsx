import { useState } from 'react';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconTrash } from '../../ui/Icons';

interface Props {
  lang: Lang;
  triggerLabelKey: string;
  subtle?: boolean;
  fullWidth?: boolean;
  disabled?: boolean;
  onConfirm: () => Promise<void>;
}

export function WipeConfirmControl({
  lang,
  triggerLabelKey,
  subtle = false,
  fullWidth = false,
  disabled = false,
  onConfirm
}: Props) {
  const [armed, setArmed] = useState(false);

  if (!armed) {
    const cls = subtle ? 'vault-link-danger' : `btn-danger ${fullWidth ? 'btn-full' : ''}`.trim();
    return (
      <button
        type="button"
        className={cls}
        disabled={disabled}
        onClick={() => setArmed(true)}
      >
        {!subtle && <IconTrash size={15} />}
        <span>{t(lang, triggerLabelKey)}</span>
      </button>
    );
  }

  return (
    <div className="wipe-confirm-box">
      <p>{t(lang, 'case.vault.wipeConfirmText')}</p>
      <div className="vault-btn-row">
        <button
          type="button"
          className="btn-danger"
          disabled={disabled}
          onClick={() => {
            setArmed(false);
            void onConfirm();
          }}
        >
          <IconTrash size={15} />
          <span>{t(lang, 'case.vault.wipeConfirmBtn')}</span>
        </button>
        <button type="button" className="btn-secondary" onClick={() => setArmed(false)}>
          {t(lang, 'case.vault.cancelBtn')}
        </button>
      </div>
    </div>
  );
}
