import { getOfficerNoteKey, type ComposedCard } from '../../engine/composer';
import { t, tEs } from '../../engine/content';
import { getLangDir } from '../../engine/lang';
import type { Lang } from '../../engine/schema';

interface Props {
  lang: Lang;
  card: ComposedCard;
}

export function GlassCardContent({ lang, card }: Props) {
  return (
    <article className={`glass-card severity-${card.severity}`} lang="es" dir="ltr">
      <div className="glass-card-meta">
        <span className={`severity-dot dot-${card.severity}`} aria-hidden="true" />
        <span className={`severity-text text-${card.severity}`}>
          {tEs(`card.severity.${card.severity}`)}
        </span>
      </div>

      <h1 className="official-title">{tEs(card.titleKey)}</h1>
      <p className="officer-note">{tEs(getOfficerNoteKey(lang))}</p>

      <div className="official-section">
        <span className="block-label">{tEs('card.label.summary')}</span>
        <p>{tEs(card.summaryKey)}</p>
      </div>

      {card.factKeys.length > 0 && (
        <div className="official-section">
          <span className="block-label">{tEs('card.label.facts')}</span>
          <ul className="official-facts-list">
            {card.factKeys.map((k) => (
              <li key={k}>{tEs(k)}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="official-section">
        <span className="block-label label-alert">{tEs('card.label.redFlag')}</span>
        <p>{tEs(card.redFlagKey)}</p>
      </div>

      <div className="official-request">
        <span className="block-label label-request">{tEs('card.label.request')}</span>
        <p>{tEs(card.requestKey)}</p>
        {card.extraRequestKeys.map((k) => (
          <p key={k} className="official-extra-req">{tEs(k)}</p>
        ))}
      </div>

      {lang !== 'es' && (
        <details className="user-preview" lang={lang} dir={getLangDir(lang)}>
          <summary>{t(lang, 'card.translationToggle')}</summary>
          <div className="user-preview-body">
            <strong>{t(lang, card.titleKey)}</strong>
            <p>{t(lang, card.summaryKey)}</p>
            {card.factKeys.length > 0 && (
              <ul>
                {card.factKeys.map((k) => <li key={k}>{t(lang, k)}</li>)}
              </ul>
            )}
            <p>{t(lang, card.requestKey)}</p>
            {card.extraRequestKeys.map((k) => <p key={k}>{t(lang, k)}</p>)}
          </div>
        </details>
      )}
    </article>
  );
}
