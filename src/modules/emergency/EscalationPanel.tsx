import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { IconPhone, IconStop, IconVolume } from '../../ui/Icons';

interface Props {
  lang: Lang;
  rightsKey: string;
  ttsAvailable: boolean;
  ttsSpeaking: boolean;
  onSpeak: (text: string) => void;
  onStop: () => void;
}

const HOTLINES = [
  { num: '112', labelKey: 'hotline.112', urgent: true },
  { num: '061', labelKey: 'hotline.061', urgent: false },
  { num: '016', labelKey: 'hotline.016', urgent: false },
  { num: '028', labelKey: 'hotline.028', urgent: false }
] as const;

export function EscalationPanel({
  lang,
  rightsKey,
  ttsAvailable,
  ttsSpeaking,
  onSpeak,
  onStop
}: Props) {
  const esSpeech = `${tEs('glass.escalationTitle')}. ${tEs('glass.escalationText')} ${tEs(rightsKey)}`;

  return (
    <section className="escalation-panel" aria-label={t(lang, 'glass.escalationTitle')}>
      <p className="escalation-hint">{t(lang, 'glass.escalationHint')}</p>

      <div className="escalation-card" lang="es" dir="ltr">
        <div className="escalation-card-head">
          <h3>{tEs('glass.escalationTitle')}</h3>
          {ttsAvailable && (
            <button
              type="button"
              className="glass-tool-btn"
              onClick={() => (ttsSpeaking ? onStop() : onSpeak(esSpeech))}
            >
              {ttsSpeaking ? <IconStop size={16} /> : <IconVolume size={16} />}
              <span>{ttsSpeaking ? t(lang, 'glass.ttsStop') : t(lang, 'glass.ttsSpeak')}</span>
            </button>
          )}
        </div>
        <p className="escalation-main-text">{tEs('glass.escalationText')}</p>
        <div className="escalation-rights">
          <span className="block-label">{tEs('card.label.rights')}</span>
          <p>{tEs(rightsKey)}</p>
        </div>
      </div>

      <div className="hotlines-box">
        <p className="hotlines-title">{t(lang, 'glass.hotlinesTitle')}</p>
        <div className="hotlines-grid">
          {HOTLINES.map((line) => (
            <a
              key={line.num}
              href={`tel:${line.num}`}
              className={`hotline-btn ${line.urgent ? 'hotline-primary' : ''}`.trim()}
            >
              <IconPhone size={16} />
              <strong>{line.num}</strong>
              <span>{t(lang, line.labelKey)}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
