import { useEffect, useState } from 'react';
import { getAuthorMailto, PROJECT_CONTACT } from '../../config/contact';
import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import '../../styles/about.css';
import { isTelemetryEnabled, setTelemetryEnabled } from '../../telemetry/beacon';
import {
  IconBrand,
  IconCheck,
  IconClose,
  IconCopy,
  IconExternalLink,
  IconMail,
  IconShieldCheck
} from '../../ui/Icons';

interface Props {
  lang: Lang;
  onClose: () => void;
}

export default function AboutModal({ lang, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const [telemetryOn, setTelemetryOn] = useState(() => isTelemetryEnabled());

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROJECT_CONTACT.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleTelemetryToggle = (checked: boolean) => {
    setTelemetryEnabled(checked);
    setTelemetryOn(checked);
  };

  return (
    <div
      className="about-backdrop no-print"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="about-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-dialog-title"
      >
        <header className="about-head">
          <div className="about-title-group">
            <span className="about-brand-pill" aria-hidden="true">
              <IconBrand size={34} />
            </span>
            <h2 id="about-dialog-title" className="about-title">
              {t(lang, 'about.title')}
            </h2>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            aria-label={t(lang, 'about.close')}
            onClick={onClose}
          >
            <IconClose size={20} />
          </button>
        </header>

        <div className="about-section">
          <h3 className="about-section-title">{t(lang, 'about.missionTitle')}</h3>
          <p className="about-body">{t(lang, 'about.missionBody')}</p>
        </div>

        <div className="about-section">
          <h3 className="about-section-title">{t(lang, 'about.contactTitle')}</h3>
          <p className="about-body">{t(lang, 'about.contactHint')}</p>

          <div className="about-contact-actions">
            <a className="about-mailto-btn" href={getAuthorMailto()}>
              <IconMail size={17} />
              <span>{t(lang, 'about.emailBtn')}</span>
            </a>
            <button
              type="button"
              className="about-copy-btn"
              onClick={() => void handleCopyEmail()}
            >
              {copied ? <IconCheck size={15} /> : <IconCopy size={15} />}
              <span>{t(lang, copied ? 'about.emailCopied' : 'about.copyEmail')}</span>
            </button>
          </div>

          <p className="about-email-caption" dir="ltr">
            {PROJECT_CONTACT.email}
          </p>

          <div className="about-links-list">
            <a
              className="about-ext-link"
              href={PROJECT_CONTACT.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{t(lang, 'about.githubLink')}</span>
              <IconExternalLink size={16} />
            </a>
            <a
              className="about-ext-link"
              href={PROJECT_CONTACT.ngoReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{t(lang, 'about.ngoLink')}</span>
              <IconExternalLink size={16} />
            </a>
          </div>
        </div>

        <div className="about-privacy-card">
          <h3 className="about-section-title">{t(lang, 'about.telemetry.title')}</h3>
          <label className="about-toggle-row">
            <input
              type="checkbox"
              checked={telemetryOn}
              onChange={(e) => handleTelemetryToggle(e.target.checked)}
            />
            <span>{t(lang, 'about.telemetry.toggleLabel')}</span>
          </label>
          <p className="about-privacy-note">{t(lang, 'about.telemetry.note')}</p>
        </div>

        <div className="about-tech-card">
          <h3 className="about-section-title">
            <IconShieldCheck size={18} />
            <span>{t(lang, 'about.tech.title')}</span>
          </h3>
          <ul className="about-tech-list">
            <li>{t(lang, 'about.tech.crypto')}</li>
            <li>{t(lang, 'about.tech.storage')}</li>
            <li>{t(lang, 'about.tech.telemetry')}</li>
            <li>{t(lang, 'about.tech.license')}</li>
          </ul>
        </div>

        <div className="about-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            {t(lang, 'about.close')}
          </button>
        </div>
      </section>
    </div>
  );
}
