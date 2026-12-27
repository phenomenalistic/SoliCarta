import { memo } from 'react';
import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { CasePrintAnnex } from './CasePrintAnnex';
import { bi, CasePrintGroundsSection, CasePrintProfileSection } from './CasePrintSections';
import { sortIncidentsChronologically, type GapAnalysis } from './gapChecker';
import { EVIDENCE_ITEM_IDS, type OarCaseData } from './schema';

interface Props {
  lang: Lang;
  data: OarCaseData;
  analysis: GapAnalysis;
  previewUrls: Record<string, string>;
  includeGaps?: boolean;
}

export const CasePrintSheet = memo(function CasePrintSheet({
  lang,
  data,
  analysis,
  previewUrls,
  includeGaps = false
}: Props) {
  const sortedIncidents = sortIncidentsChronologically(data.incidents);
  const emptyVal = bi(lang, 'case.print.emptyVal');
  const today = new Date().toISOString().slice(0, 10);
  const langPair = lang === 'es' ? 'ES' : `ES · ${lang.toUpperCase()}`;
  const applicant = data.profile.fullNameOrAlias.trim();
  const oarNum = data.profile.oarCaseNumber.trim();
  const markedEvidence = EVIDENCE_ITEM_IDS.filter((id) => data.evidence[id] !== 'unset').length;

  return (
    <article className="case-print-sheet" aria-hidden="true" lang="es" dir="ltr">
      <header className="print-doc-header">
        <div>
          <div className="print-brand">{`${tEs('brand.name').toUpperCase()} · DOSSIER PREPARATORIO · EXPEDIENTE OAR`}</div>
          <h1 className="print-doc-title">{tEs('case.print.docTitle')}</h1>
          {lang !== 'es' && <p className="print-doc-sub">{t(lang, 'case.print.docTitle')}</p>}
          {applicant && <div className="print-doc-applicant">{applicant}</div>}
        </div>
        <div className="print-doc-meta metric-stipple tabular-nums">
          <div>{`${today} · ${langPair}`}</div>
          {oarNum && <div>{`OAR: ${oarNum}`}</div>}
          <div>{tEs('case.print.generated')}</div>
        </div>
      </header>

      <CasePrintProfileSection lang={lang} profile={data.profile} emptyVal={emptyVal} />
      <CasePrintGroundsSection lang={lang} grounds={data.grounds} emptyVal={emptyVal} />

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
              <p className="print-source-line">
                <em>
                  {bi(
                    lang,
                    inc.sourceType === 'secondhand'
                      ? 'case.incidents.sourceSecondhandPrint'
                      : 'case.incidents.sourceFirsthandPrint'
                  )}
                </em>
              </p>
              {inc.actor && <p><strong>{bi(lang, 'case.incidents.actor')}:</strong> {inc.actor}</p>}
              <p><strong>{bi(lang, 'case.incidents.facts')}:</strong> {inc.facts}</p>
              {inc.witnesses && <p><strong>{bi(lang, 'case.incidents.witnesses')}:</strong> {inc.witnesses}</p>}
              {inc.policeResponse && <p><strong>{bi(lang, 'case.incidents.police')}:</strong> {inc.policeResponse}</p>}
              {inc.evidenceNote && <p><strong>{bi(lang, 'case.incidents.evidence')}:</strong> {inc.evidenceNote}</p>}
            </div>
          ))
        )}
      </section>

      <section className="print-section">
        <h2>{bi(lang, 'case.print.sec4')}</h2>
        <table className="print-table">
          <thead>
            <tr>
              <th>{bi(lang, 'case.print.docCol')}</th>
              <th>{bi(lang, 'case.print.statusCol')}</th>
            </tr>
          </thead>
          <tbody>
            {EVIDENCE_ITEM_IDS.map((id) => (
              <tr key={id}>
                <td>{bi(lang, `case.ev.${id}`)}</td>
                <td className="print-ev-status">{bi(lang, `case.ev.${data.evidence[id]}`)}</td>
              </tr>
            ))}
            <tr className="print-summary-row">
              <td>{bi(lang, 'case.print.markedSummary')}</td>
              <td>
                <span className="print-summary-badge">{`${markedEvidence} / ${EVIDENCE_ITEM_IDS.length}`}</span>
              </td>
            </tr>
          </tbody>
        </table>
        {data.missingEvidenceReason.trim() && (
          <div className="print-block">
            <strong>{bi(lang, 'case.print.missingEvidenceTitle')}:</strong>
            <p>{data.missingEvidenceReason}</p>
          </div>
        )}
        {data.evidenceNotes.trim() && (
          <div className="print-block">
            <strong>{bi(lang, 'case.evidence.notesLabel')}:</strong>
            <p>{data.evidenceNotes}</p>
          </div>
        )}
      </section>

      {includeGaps && (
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
      )}

      <CasePrintAnnex
        lang={lang}
        attachments={data.attachments}
        sortedIncidents={sortedIncidents}
        previewUrls={previewUrls}
      />

      <footer className="print-footer">
        <div className="print-footer-brand">Foliario · CONFIDENCIAL</div>
        <div>{bi(lang, 'case.print.disclaimer')}</div>
      </footer>
    </article>
  );
});
