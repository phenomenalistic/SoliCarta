import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { sortIncidentsChronologically, type GapAnalysis } from './gapChecker';
import {
  HTML_DOSSIER_CSS,
  biHtml,
  biText,
  escapeHtml,
  renderAnnexHtml
} from './htmlExportParts';
import { EVIDENCE_ITEM_IDS, type OarCaseData } from './schema';

export { escapeHtml, safeDownloadName } from './htmlExportParts';

export interface LawyerHtmlOptions {
  lang: Lang;
  data: OarCaseData;
  analysis: GapAnalysis;
  attachmentBytes: Record<string, Uint8Array>;
  generatedDate?: string;
}

function fieldVal(raw: string, emptyHtml: string): string {
  const trimmed = raw.trim();
  return trimmed ? escapeHtml(trimmed) : emptyHtml;
}

export function buildLawyerHtmlDossier({
  lang,
  data,
  analysis,
  attachmentBytes,
  generatedDate
}: LawyerHtmlOptions): string {
  const sorted = sortIncidentsChronologically(data.incidents);
  const emptyHtml = biHtml(lang, 'case.print.emptyVal');
  const today = escapeHtml(generatedDate ?? new Date().toISOString().slice(0, 10));
  const titleText = escapeHtml(`${tEs('brand.name')} — ${tEs('case.print.docTitle')}`);
  const subTitle = lang !== 'es' ? `<p class="doc-sub">${escapeHtml(t(lang, 'case.print.docTitle'))}</p>` : '';

  const sec1 =
    `<section><h2>${biHtml(lang, 'case.print.sec1')}</h2><div class="grid">` +
    `<div><span>${biHtml(lang, 'case.profile.name')}:</span> <strong>${fieldVal(data.profile.fullNameOrAlias, emptyHtml)}</strong></div>` +
    `<div><span>${biHtml(lang, 'case.profile.nationality')}:</span> <strong>${fieldVal(data.profile.nationality, emptyHtml)}</strong></div>` +
    `<div><span>${biHtml(lang, 'case.profile.dob')}:</span> <strong>${fieldVal(data.profile.dob, emptyHtml)}</strong></div>` +
    `<div><span>${biHtml(lang, 'case.profile.entryDate')}:</span> <strong>${fieldVal(data.profile.spainEntryDate, emptyHtml)}</strong></div>` +
    `<div><span>${biHtml(lang, 'case.profile.docStatus')}:</span> <strong>${biHtml(lang, `case.doc.${data.profile.docStatus}`)}</strong></div>` +
    `<div><span>${biHtml(lang, 'case.profile.nie')}:</span> <strong>${fieldVal(data.profile.nieOrExp, emptyHtml)}</strong></div>` +
    `<div><span>${biHtml(lang, 'case.profile.city')}:</span> <strong>${fieldVal(data.profile.cityInSpain, emptyHtml)}</strong></div>` +
    `<div><span>${biHtml(lang, 'case.profile.interviewDate')}:</span> <strong>${fieldVal(data.profile.interviewDate, emptyHtml)}</strong></div>` +
    `</div>` +
    (data.profile.vulnerabilityOrHealth.trim()
      ? `<div class="blk"><strong>${biHtml(lang, 'case.profile.health')}:</strong><p>${escapeHtml(data.profile.vulnerabilityOrHealth)}</p></div>`
      : '') +
    `</section>`;

  const groundsList =
    data.grounds.categories.length === 0
      ? `<p>${emptyHtml}</p>`
      : `<ul>${data.grounds.categories.map((g) => `<li>${biHtml(lang, `case.ground.${g}`)}</li>`).join('')}</ul>`;
  const actorsList =
    data.grounds.persecutorActors.length > 0
      ? `<div class="blk"><strong>${biHtml(lang, 'case.grounds.persecutorLabel')}:</strong><ul>${data.grounds.persecutorActors.map((a) => `<li>${biHtml(lang, `case.actor.${a}`)}</li>`).join('')}</ul></div>`
      : '';
  const formsList =
    data.grounds.persecutionForms.length > 0
      ? `<div class="blk"><strong>${biHtml(lang, 'case.grounds.formsLabel')}:</strong><ul>${data.grounds.persecutionForms.map((f) => `<li>${biHtml(lang, `case.form.${f}`)}</li>`).join('')}</ul></div>`
      : '';
  const protMode = data.grounds.stateProtectionTried
    ? biHtml(lang, `case.protection.${data.grounds.stateProtectionTried}`)
    : emptyHtml;

  const sec2 =
    `<section><h2>${biHtml(lang, 'case.print.sec2')}</h2>` +
    `<div class="blk"><strong>${biHtml(lang, 'case.grounds.categoriesLabel')}:</strong>${groundsList}</div>` +
    actorsList +
    formsList +
    `<div class="blk"><strong>${biHtml(lang, 'case.grounds.protectionModeLabel')}:</strong> <span>${protMode}</span></div>` +
    `<div class="blk"><strong>${biHtml(lang, 'case.grounds.protectionDetails')}:</strong><p>${fieldVal(data.grounds.stateProtectionDetails, emptyHtml)}</p></div>` +
    `<div class="blk"><strong>${biHtml(lang, 'case.grounds.internalFlight')}:</strong><p>${fieldVal(data.grounds.internalFlightReason, emptyHtml)}</p></div>` +
    `</section>`;

  const sec3Body =
    sorted.length === 0
      ? `<p>${emptyHtml}</p>`
      : sorted
          .map((inc, idx) => {
            const prec = escapeHtml(
              tEs(inc.datePrecision === 'exact' ? 'case.incidents.precisionExact' : 'case.incidents.precisionApprox')
            );
            const place = inc.place.trim() ? ` · ${escapeHtml(inc.place)}` : '';
            return (
              `<div class="inc"><div class="inc-head"><strong>#${idx + 1} · ${fieldVal(inc.date, emptyHtml)}</strong><span>(${prec})${place}</span></div>` +
              (inc.actor.trim() ? `<p><strong>${biHtml(lang, 'case.incidents.actor')}:</strong> ${escapeHtml(inc.actor)}</p>` : '') +
              `<p><strong>${biHtml(lang, 'case.incidents.facts')}:</strong> ${escapeHtml(inc.facts)}</p>` +
              (inc.policeResponse.trim() ? `<p><strong>${biHtml(lang, 'case.incidents.police')}:</strong> ${escapeHtml(inc.policeResponse)}</p>` : '') +
              (inc.evidenceNote.trim() ? `<p><strong>${biHtml(lang, 'case.incidents.evidence')}:</strong> ${escapeHtml(inc.evidenceNote)}</p>` : '') +
              `</div>`
            );
          })
          .join('');
  const sec3 = `<section><h2>${biHtml(lang, 'case.print.sec3')}</h2>${sec3Body}</section>`;

  const evRows = EVIDENCE_ITEM_IDS.map(
    (id) =>
      `<tr><td>${biHtml(lang, `case.ev.${id}`)}</td><td class="ev-st">${biHtml(lang, `case.ev.${data.evidence[id]}`)}</td></tr>`
  ).join('');
  const sec4 =
    `<section><h2>${biHtml(lang, 'case.print.sec4')}</h2><table><tbody>${evRows}</tbody></table>` +
    (data.evidenceNotes.trim()
      ? `<div class="blk"><strong>${biHtml(lang, 'case.evidence.notesLabel')}:</strong><p>${escapeHtml(data.evidenceNotes)}</p></div>`
      : '') +
    `</section>`;

  const sec5Body =
    analysis.gaps.length === 0
      ? `<p>${biHtml(lang, 'case.print.noGaps')}</p>`
      : `<ul>${analysis.gaps
          .map(
            (g) =>
              `<li><strong>[${escapeHtml(tEs(g.severity === 'critical' ? 'case.gap.criticalBadge' : 'case.gap.warningBadge'))}]</strong> ${biHtml(lang, g.titleKey)}</li>`
          )
          .join('')}</ul>`;
  const sec5 = `<section><h2>${biHtml(lang, 'case.print.sec5')}</h2>${sec5Body}</section>`;

  const sec6 = renderAnnexHtml(lang, data, sorted, attachmentBytes);
  const printBtnLabel = escapeHtml(biText(lang, 'case.export.pdfBtn'));

  return (
    `<!doctype html><html lang="es" dir="ltr"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${titleText}</title><style>${HTML_DOSSIER_CSS}</style></head><body>` +
    `<div class="toolbar no-print"><span class="toolbar-note">${biHtml(lang, 'case.print.htmlToolbarNote')}</span>` +
    `<button type="button" class="print-btn" id="sc-print-btn">${printBtnLabel}</button></div>` +
    `<article class="sheet"><header class="doc-head"><div>` +
    `<div class="brand">${escapeHtml(tEs('brand.name'))} · solicarta.org</div>` +
    `<h1>${escapeHtml(tEs('case.print.docTitle'))}</h1>${subTitle}</div>` +
    `<div class="doc-meta"><div>${today}</div><div>${escapeHtml(tEs('case.print.generated'))}</div></div></header>` +
    sec1 + sec2 + sec3 + sec4 + sec5 + sec6 +
    `<footer>${biHtml(lang, 'case.print.disclaimer')}</footer></article>` +
    `<script>document.getElementById('sc-print-btn').addEventListener('click',function(){window.print();});</script>` +
    `</body></html>`
  );
}

export function downloadHtmlDossierFile(html: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `solicarta-dossier-${stamp}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
