import { useCallback, useEffect, useRef, useState } from 'react';
import { t, tEs } from '../../engine/content';
import type { EmergencyCard, Lang } from '../../engine/schema';
import { useSpanishTts } from '../../pwa/tts';
import { useWakeLock } from '../../pwa/wakeLock';
import { HoldToExitButton } from '../../ui/HoldToExitButton';
import { IconPhone, IconShieldAlert, IconStop, IconSun, IconVolume } from '../../ui/Icons';
import { EscalationPanel } from './EscalationPanel';
import { CardFeedbackBox, OfficerRepliesPanel } from './OfficerRepliesPanel';

interface Props {
  lang: Lang;
  scenarioId: string;
  card: EmergencyCard;
  onBack: () => void;
}

export function OfficerCardView({ lang, scenarioId, card, onBack }: Props) {
  const [escalationOpen, setEscalationOpen] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const lockedRef = useRef(true);
  const hintTimerRef = useRef<number | null>(null);

  const wakeActive = useWakeLock(true);
  const tts = useSpanishTts();

  const triggerHoldHint = useCallback(() => {
    setHintVisible(true);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintVisible(false), 3000);
  }, []);

  useEffect(() => {
    lockedRef.current = true;
    try {
      window.history.pushState({ scGlassCard: true }, '');
    } catch {
      // ignore history errors
    }

    const onPopState = () => {
      if (!lockedRef.current) return;
      try {
        window.history.pushState({ scGlassCard: true }, '');
      } catch {
        // ignore
      }
      triggerHoldHint();
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      lockedRef.current = false;
      window.removeEventListener('popstate', onPopState);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    };
  }, [triggerHoldHint]);

  const handleUnlock = useCallback(() => {
    lockedRef.current = false;
    tts.stop();
    onBack();
  }, [onBack, tts]);

  const cardSpeech = [
    tEs(card.titleKey),
    tEs(card.summaryKey),
    tEs(card.redFlagKey),
    tEs(card.requestKey)
  ].join('. ');

  return (
    <section className="glass-screen" aria-label={t(lang, 'glass.modeLabel')}>
      <header className="glass-bar">
        <HoldToExitButton
          label={t(lang, 'glass.holdExit')}
          holdingLabel={t(lang, 'glass.holding')}
          onUnlock={handleUnlock}
          onShortTap={triggerHoldHint}
          pulse={hintVisible}
        />

        <div className="glass-tools">
          {wakeActive && (
            <span className="wake-indicator" title={t(lang, 'glass.wakeActive')} aria-label={t(lang, 'glass.wakeActive')}>
              <IconSun size={16} />
            </span>
          )}
          {tts.available && (
            <button
              type="button"
              className={`glass-tool-btn ${tts.speaking ? 'is-active' : ''}`.trim()}
              onClick={() => (tts.speaking ? tts.stop() : tts.speak(cardSpeech))}
            >
              {tts.speaking ? <IconStop size={16} /> : <IconVolume size={16} />}
              <span>{tts.speaking ? t(lang, 'glass.ttsStop') : t(lang, 'glass.ttsSpeak')}</span>
            </button>
          )}
          <a className="glass-call-112" href="tel:112" aria-label={t(lang, 'home.call112')}>
            <IconPhone size={15} />
            <span>112</span>
          </a>
        </div>
      </header>

      {hintVisible && (
        <div className="hold-hint-toast" role="status" aria-live="polite">
          {t(lang, 'glass.holdHint')}
        </div>
      )}

      <p className="show-prompt">{t(lang, 'card.showPrompt')}</p>

      <article className={`glass-card severity-${card.severity}`} lang="es">
        <div className="glass-card-meta">
          <span className={`severity-dot dot-${card.severity}`} aria-hidden="true" />
          <span className={`severity-text text-${card.severity}`}>
            {tEs(`card.severity.${card.severity}`)}
          </span>
        </div>

        <h1 className="official-title">{tEs(card.titleKey)}</h1>
        <p className="officer-note">{tEs('card.officerNote')}</p>

        <div className="official-section">
          <span className="block-label">{tEs('card.label.summary')}</span>
          <p>{tEs(card.summaryKey)}</p>
        </div>

        <div className="official-section">
          <span className="block-label label-alert">{tEs('card.label.redFlag')}</span>
          <p>{tEs(card.redFlagKey)}</p>
        </div>

        <div className="official-request">
          <span className="block-label label-request">{tEs('card.label.request')}</span>
          <p>{tEs(card.requestKey)}</p>
        </div>

        {lang !== 'es' && (
          <details className="user-preview" lang={lang}>
            <summary>{t(lang, 'card.translationToggle')}</summary>
            <div className="user-preview-body">
              <strong>{t(lang, card.titleKey)}</strong>
              <p>{t(lang, card.summaryKey)}</p>
              <p>{t(lang, card.requestKey)}</p>
            </div>
          </details>
        )}
      </article>

      <OfficerRepliesPanel lang={lang} scenarioId={scenarioId} />

      <div className="escalation-wrap">
        <button
          type="button"
          className={`btn-escalation-toggle ${escalationOpen ? 'is-open' : ''}`.trim()}
          aria-expanded={escalationOpen}
          onClick={() => setEscalationOpen((v) => !v)}
        >
          <IconShieldAlert size={17} />
          <span>{escalationOpen ? t(lang, 'glass.escalationClose') : t(lang, 'glass.escalationOpen')}</span>
        </button>

        {escalationOpen && (
          <EscalationPanel
            lang={lang}
            rightsKey={card.rightsKey}
            ttsAvailable={tts.available}
            ttsSpeaking={tts.speaking}
            onSpeak={tts.speak}
            onStop={tts.stop}
          />
        )}
      </div>

      <CardFeedbackBox lang={lang} scenarioId={scenarioId} />

      <p className="disclaimer">{t(lang, 'card.disclaimer')}</p>
    </section>
  );
}
