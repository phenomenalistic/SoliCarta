import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComposedCard } from '../../engine/composer';
import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { useSpanishTts } from '../../pwa/tts';
import { useWakeLock } from '../../pwa/wakeLock';
import { HoldToExitButton } from '../../ui/HoldToExitButton';
import { IconPhone, IconScreenOn, IconShieldAlert, IconStop, IconVolume } from '../../ui/Icons';
import { EscalationPanel } from './EscalationPanel';
import { GlassCardContent } from './GlassCardContent';
import { CardFeedbackBox, OfficerRepliesPanel } from './OfficerRepliesPanel';

interface Props {
  lang: Lang;
  scenarioId: string;
  card: ComposedCard;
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
    ...card.factKeys.map((k) => tEs(k)),
    tEs(card.redFlagKey),
    tEs(card.requestKey),
    ...card.extraRequestKeys.map((k) => tEs(k))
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

      <div className="show-prompt-row">
        <p className="show-prompt">{t(lang, 'card.showPrompt')}</p>
        {wakeActive && (
          <span className="wake-badge">
            <IconScreenOn size={14} />
            <span>{t(lang, 'glass.wakeActive')}</span>
          </span>
        )}
      </div>

      <GlassCardContent lang={lang} card={card} />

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
