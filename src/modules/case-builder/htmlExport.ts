import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { sortIncidentsChronologically, type GapAnalysis } from './gapChecker';
import {
  HTML_DOSSIER_CSS,
  biHtml,
  escapeHtml,
  renderAnnexHtml
} from './htmlExportParts';
import {
  renderSec1Profile,
  renderSec2Grounds,
  renderSec3Incidents,
  renderSec4Evidence,
  renderSec5Gaps
} from './htmlExportSections';
import type { OarCaseData } from './schema';

export { escapeHtml, safeDownloadName } from './htmlExportParts';

export interface LawyerHtmlOptions {
  lang: Lang;
  data: OarCaseData;
  analysis: GapAnalysis;
  attachmentBytes: Record<string, Uint8Array>;
  generatedDate?: string;
  includeGaps?: boolean;
}

export function buildLawyerHtmlDossier({
  lang,
  data,
  analysis,
  attachmentBytes,
  generatedDate,
  includeGaps = false
}: LawyerHtmlOptions): string {
  const sorted = sortIncidentsChronologically(data.incidents);
  const emptyHtml = biHtml(lang, 'case.print.emptyVal');
  const today = escapeHtml(generatedDate ?? new Date().toISOString().slice(0, 10));
  const langPair = escapeHtml(lang === 'es' ? 'ES' : `ES · ${lang.toUpperCase()}`);
  const titleText = escapeHtml(`${tEs('brand.name')} — ${tEs('case.print.docTitle')}`);
  const subTitle =
    lang !== 'es' ? `<p class="doc-sub">${escapeHtml(t(lang, 'case.print.docTitle'))}</p>` : '';
  const applicant = data.profile.fullNameOrAlias.trim()
    ? `<div class="doc-applicant">${escapeHtml(data.profile.fullNameOrAlias.trim())}</div>`
    : '';
  const oarMeta = data.profile.oarCaseNumber.trim()
    ? `<div>OAR: ${escapeHtml(data.profile.oarCaseNumber.trim())}</div>`
    : '';

  const sec1 = renderSec1Profile(lang, data, emptyHtml);
  const sec2 = renderSec2Grounds(lang, data, emptyHtml);
  const sec3 = renderSec3Incidents(lang, sorted, emptyHtml);
  const sec4 = renderSec4Evidence(lang, data);
  const sec5 = includeGaps ? renderSec5Gaps(lang, analysis) : '';
  const sec6 = renderAnnexHtml(lang, data, sorted, attachmentBytes);
  const printBtnLabel = escapeHtml(
    lang === 'es'
      ? tEs('case.export.pdfBtn')
      : `${tEs('case.export.pdfBtn')} · ${t(lang, 'case.export.pdfBtn')}`
  );

  return (
    `<!doctype html><html lang="es" dir="ltr"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${titleText}</title><style>${HTML_DOSSIER_CSS}</style></head><body>` +
    `<div class="toolbar no-print"><span class="toolbar-note">${biHtml(lang, 'case.print.htmlToolbarNote')}</span>` +
    `<button type="button" class="print-btn" id="sc-print-btn">${printBtnLabel}</button></div>` +
    `<article class="sheet"><header class="doc-head"><div>` +
    `<div class="brand">${escapeHtml(tEs('brand.name').toUpperCase())} · DOSSIER PREPARATORIO · EXPEDIENTE OAR</div>` +
    `<h1>${escapeHtml(tEs('case.print.docTitle'))}</h1>${subTitle}${applicant}</div>` +
    `<div class="doc-meta metric-stipple"><div>${today} · ${langPair}</div>${oarMeta}<div>${escapeHtml(tEs('case.print.generated'))}</div></div></header>` +
    sec1 + sec2 + sec3 + sec4 + sec5 + sec6 +
    `<footer><div class="foot-brand">Foliario · CONFIDENCIAL</div><div>${biHtml(lang, 'case.print.disclaimer')}</div></footer></article>` +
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
  a.download = `foliario-dossier-${stamp}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
