import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { CasePrintAnnex } from './CasePrintAnnex';
import { sortIncidentsChronologically, type GapAnalysis } from './gapChecker';
import { EVIDENCE_ITEM_IDS, type OarCaseData } from './schema';

interface Props {
  lang: Lang;
  data: OarCaseData;
  analysis: GapAnalysis;
  previewUrls: Record<string, string>;
}

function bi(lang: Lang, key: string): string {
  const es = tEs(key);
  return lang === 'es' ? es : `${es} / ${t(lang, key)}`;
}

export function CasePrintSheet({ lang, data, analysis, previewUrls }: Props) {
  const sortedIncidents = sortIncidentsChronologically(data.incidents);
  const emptyVal = bi(lang, 'case.print.emptyVal');
  const today = new Date().toISOString().slice(0, 10);

  return (
    <article className="case-print-sheet" aria-hidden="true" lang="es" dir="ltr">
      <header className="print-doc-header">
        <div>
          <div className="print-brand">{tEs('brand.name')} · solicarta.org</div>
          <h1 className="print-doc-title">{tEs('case.print.docTitle')}</h1>
          {lang !== 'es' && <p className="print-doc-sub">{t(lang, 'case.print.docTitle')}</p>}
        </div>
        <div className="print-doc-meta">
          <div>{today}</div>
          <div>{tEs('case.print.generated')}</div>
        </div>
      </header>

      <section className="print-section">
        <h2>{bi(lang, 'case.print.sec1')}</h2>
        <div className="print-grid">
          <div><span>{bi(lang, 'case.profile.name')}:</span> <strong>{data.profile.fullNameOrAlias || emptyVal}</strong></div>
          <div><span>{bi(lang, 'case.profile.nationality')}:</span> <strong>{data.profile.nationality || emptyVal}</strong></div>
          <div><span>{bi(lang, 'case.profile.dob')}:</span> <strong>{data.profile.dob || emptyVal}</strong></div>
          <div><span>{bi(lang, 'case.profile.entryDate')}:</span> <strong>{data.profile.spainEntryDate || emptyVal}</strong></div>
          <div><span>{bi(lang, 'case.profile.docStatus')}:</span> <strong>{bi(lang, `case.doc.${data.profile.docStatus}`)}</strong></div>
          <div><span>{bi(lang, 'case.profile.nie')}:</span> <strong>{data.profile.nieOrExp || emptyVal}</strong></div>
          <div><span>{bi(lang, 'case.profile.city')}:</span> <strong>{data.profile.cityInSpain || emptyVal}</strong></div>
          <div><span>{bi(lang, 'case.profile.interviewDate')}:</span> <strong>{data.profile.interviewDate || emptyVal}</strong></div>
        </div>
        {data.profile.vulnerabilityOrHealth && (
          <div className="print-block">
            <strong>{bi(lang, 'case.profile.health')}:</strong>
            <p>{data.profile.vulnerabilityOrHealth}</p>
          </div>
        )}
      </section>

      <section className="print-section">
        <h2>{bi(lang, 'case.print.sec2')}</h2>
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.categoriesLabel')}:</strong>
          {data.grounds.categories.length === 0 ? (
            <p>{emptyVal}</p>
          ) : (
            <ul className="print-list">
              {data.grounds.categories.map((gid) => (
                <li key={gid}>{bi(lang, `case.ground.${gid}`)}</li>
              ))}
            </ul>
          )}
        </div>
        {data.grounds.persecutorActors.length > 0 && (
          <div className="print-block">
            <strong>{bi(lang, 'case.grounds.persecutorLabel')}:</strong>
            <ul className="print-list">
              {data.grounds.persecutorActors.map((aid) => (
                <li key={aid}>{bi(lang, `case.actor.${aid}`)}</li>
              ))}
            </ul>
          </div>
        )}
        {data.grounds.persecutionForms.length > 0 && (
          <div className="print-block">
            <strong>{bi(lang, 'case.grounds.formsLabel')}:</strong>
            <ul className="print-list">
              {data.grounds.persecutionForms.map((fid) => (
                <li key={fid}>{bi(lang, `case.form.${fid}`)}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.protectionModeLabel')}:</strong>{' '}
          <span>
            {data.grounds.stateProtectionTried
              ? bi(lang, `case.protection.${data.grounds.stateProtectionTried}`)
              : emptyVal}
          </span>
        </div>
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.protectionDetails')}:</strong>
          <p>{data.grounds.stateProtectionDetails || emptyVal}</p>
        </div>
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.internalFlight')}:</strong>
          <p>{data.grounds.internalFlightReason || emptyVal}</p>
        </div>
      </section>

      <section className="print-section">
        <h2>{bi(lang, 'case.print.sec3')}</h2>
        {sortedIncidents.length === 0 ? (
          <p>{emptyVal}</p>
        ) : (
          sortedIncidents.map((inc, idx) => (
            <div key={inc.id} className="print-incident">
              <div className="print-incident-head">
                <strong>#{idx + 1} · {inc.date || emptyVal}</strong>
                <span>
                  ({tEs(inc.datePrecision === 'exact' ? 'case.incidents.precisionExact' : 'case.incidents.precisionApprox')})
                  {inc.place ? ` · ${inc.place}` : ''}
                </span>
              </div>
              {inc.actor && <p><strong>{bi(lang, 'case.incidents.actor')}:</strong> {inc.actor}</p>}
              <p><strong>{bi(lang, 'case.incidents.facts')}:</strong> {inc.facts}</p>
              {inc.policeResponse && <p><strong>{bi(lang, 'case.incidents.police')}:</strong> {inc.policeResponse}</p>}
              {inc.evidenceNote && <p><strong>{bi(lang, 'case.incidents.evidence')}:</strong> {inc.evidenceNote}</p>}
            </div>
          ))
        )}
      </section>

      <section className="print-section">
        <h2>{bi(lang, 'case.print.sec4')}</h2>
        <table className="print-table">
          <tbody>
            {EVIDENCE_ITEM_IDS.map((id) => (
              <tr key={id}>
                <td>{bi(lang, `case.ev.${id}`)}</td>
                <td className="print-ev-status">{bi(lang, `case.ev.${data.evidence[id]}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.evidenceNotes && (
          <div className="print-block">
            <strong>{bi(lang, 'case.evidence.notesLabel')}:</strong>
            <p>{data.evidenceNotes}</p>
          </div>
        )}
      </section>

      <section className="print-section">
        <h2>{bi(lang, 'case.print.sec5')}</h2>
        {analysis.gaps.length === 0 ? (
          <p>{bi(lang, 'case.print.noGaps')}</p>
        ) : (
          <ul className="print-list">
            {analysis.gaps.map((g) => (
              <li key={g.code}>
                <strong>[{tEs(g.severity === 'critical' ? 'case.gap.criticalBadge' : 'case.gap.warningBadge')}]</strong>{' '}
                {bi(lang, g.titleKey)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <CasePrintAnnex
        lang={lang}
        attachments={data.attachments}
        sortedIncidents={sortedIncidents}
        previewUrls={previewUrls}
      />

      <footer className="print-footer">{bi(lang, 'case.print.disclaimer')}</footer>
    </article>
  );
}
