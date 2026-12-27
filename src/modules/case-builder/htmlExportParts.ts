import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { bytesToBase64 } from './cryptoUtils';
import { formatFileSize } from './media';
import type { AttachmentMeta, Incident, OarCaseData } from './schema';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

export function safeDownloadName(raw: string, fallback: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  if (!cleaned) return fallback;
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

export function biText(lang: Lang, key: string): string {
  const es = tEs(key);
  return lang === 'es' ? es : `${es} / ${t(lang, key)}`;
}

export function biHtml(lang: Lang, key: string): string {
  return escapeHtml(biText(lang, key));
}

export function buildEpisodeIndex(
  sortedIncidents: Incident[]
): Map<string, { num: number; date: string }> {
  const map = new Map<string, { num: number; date: string }>();
  sortedIncidents.forEach((inc, idx) => {
    map.set(inc.id, { num: idx + 1, date: inc.date });
  });
  return map;
}

export const HTML_DOSSIER_CSS = `
*{box-sizing:border-box}
body{margin:0;padding:24px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#171614;background:#FFFFFF;line-height:1.5;font-size:15px}
.toolbar{max-inline-size:860px;margin-block:0 20px;margin-inline:auto;padding-block:12px;padding-inline:16px;background:#171614;color:#FFFFFF;border-radius:2px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.toolbar-note{font-size:13px;color:#FFFFFF}
.print-btn{background:#FFFFFF;color:#171614;border:1px solid #FFFFFF;border-radius:2px;padding-block:8px;padding-inline:16px;font-size:14px;font-weight:700;cursor:pointer}
.sheet{max-inline-size:860px;margin-inline:auto;background:#FFFFFF;padding-block:0 24px}
.doc-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:16px;background:#F5F3EE;border:none;border-radius:0;padding-block:24px;padding-inline:28px;margin-block-end:32px;overflow-wrap:anywhere}
.brand{font-size:11px;font-weight:700;color:#5C5953;letter-spacing:.08em;text-transform:uppercase}
h1{margin-block:6px 4px;font-size:20px;line-height:1.25;color:#171614}
.doc-sub{margin:0;font-size:14px;color:#5C5953}
.doc-applicant{margin-block:8px 0;font-size:15.5px;font-weight:700;color:#171614}
.metric-stipple{background-color:#FAF9F6;background-image:repeating-linear-gradient(90deg,transparent 0px,transparent 2px,#FAF9F6 2px,#FAF9F6 3px),repeating-linear-gradient(0deg,rgba(200,194,182,0.55) 0px,rgba(200,194,182,0.55) 1px,transparent 1px,transparent 3px);border-block:1px dashed #D6D2C8;border-inline:none;border-radius:0;padding-block:8px;padding-inline:12px;font-variant-numeric:tabular-nums}
.doc-meta{text-align:end;font-size:12px;color:#171614;overflow-wrap:anywhere}
section{margin-block-end:32px;padding-block-start:16px;border-block-start:1px solid #D6D2C8;break-inside:auto}
section.is-first{padding-block-start:0;border-block-start:none}
h2{font-size:15.5px;color:#171614;margin-block:0 12px;break-after:avoid;page-break-after:avoid}
h3{font-size:13.5px;color:#171614;margin-block:14px 8px;break-after:avoid;page-break-after:avoid}
.safeguards-box{background:#F5F3EE;border:none;border-radius:0;padding-block:14px;padding-inline:18px;margin-block-end:16px;break-inside:avoid;page-break-inside:avoid}
.safeguards-title{font-weight:700;color:#171614;margin-block-end:4px}
.safeguards-box p{margin-block:3px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.kv-table{inline-size:100%;border-collapse:collapse;table-layout:fixed;margin-block-end:12px}
.kv-table td{inline-size:50%;border:none;border-block-end:1px solid #D6D2C8;padding-block:6px;padding-inline:0 12px;font-size:13.5px;vertical-align:top;overflow-wrap:anywhere}
.kv-table span{color:#5C5953;font-size:13px}
.blk{margin-block:10px;break-inside:auto}
.blk.culmination{border-block-start:2px solid #171614;padding-block-start:12px;margin-block:18px 10px}
.blk p,.inc p{margin-block:3px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.src-line{font-size:13px;color:#5C5953}
ul{margin-block:4px;padding-inline-start:20px}
.inc{background:#F5F3EE;border:none;border-radius:0;padding-block:14px;padding-inline:18px;margin-block-end:8px;break-inside:avoid;page-break-inside:avoid}
.inc-head{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;border-block-end:1px solid #D6D2C8;padding-block-end:5px;margin-block-end:6px;font-variant-numeric:tabular-nums}
table{inline-size:100%;border-collapse:collapse;margin-block:8px}
thead{display:table-header-group}
tr{break-inside:avoid;page-break-inside:avoid}
th,td{border:none;border-block-end:1px solid #D6D2C8;padding-block:7px;padding-inline:6px;font-size:13.5px;text-align:start;vertical-align:top}
th{border-block-end:1.5px solid #171614;color:#171614;font-weight:700}
.summary-row td{border-block-end:none;padding-block-start:10px;font-weight:700}
.summary-badge{display:inline-block}
.ev-st{font-weight:700;white-space:nowrap}
.photo-grid{display:flex;flex-direction:column;gap:14px}
.photo-card{margin:0;border:1px solid #D6D2C8;border-radius:0;padding:10px;break-inside:avoid;page-break-inside:avoid}
.photo-card img{display:block;max-inline-size:100%;max-block-size:520px;object-fit:contain;margin-block:0 8px;margin-inline:auto;background:#F5F3EE}
.photo-card figcaption{font-size:13px;color:#171614}
.photo-meta{color:#5C5953;font-size:12px;margin-block-start:3px;font-variant-numeric:tabular-nums}
.pdf-btn{display:inline-block;background:#171614;color:#FFFFFF;text-decoration:none;padding-block:6px;padding-inline:12px;border-radius:2px;font-size:12.5px;font-weight:700;white-space:nowrap}
footer{margin-block-start:28px;padding-block-start:10px;border-block-start:1px solid #D6D2C8;font-size:12px;color:#5C5953}
.foot-brand{font-weight:700;color:#171614;margin-block-end:3px;letter-spacing:.04em}
@media (max-width:600px){body{padding:14px}.doc-head{flex-direction:column;gap:10px;padding-block:16px;padding-inline:16px}.doc-meta{text-align:start}.ev-st{white-space:normal}.kv-table td{display:block;inline-size:100%;padding-block:5px;padding-inline:0}}
@media print{@page{size:A4 portrait;margin:18mm 18mm 20mm 18mm}body{background:#FFFFFF;padding:0;font-size:9.5pt;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact}.no-print{display:none!important}.sheet{max-inline-size:none;padding:0}.doc-head{padding-block:7mm;padding-inline:8mm;margin-block-end:10mm}.metric-stipple{border-block:.75pt dashed #D6D2C8}section{margin-block-end:10mm;padding-block-start:3.5mm;border-block-start:.5pt solid #D6D2C8;break-inside:auto}section.is-first{padding-block-start:0;border-block-start:none}.blk{break-inside:auto}.blk.culmination{border-block-start:1.5pt solid #171614;padding-block-start:3.5mm;margin-block-start:5mm}h2,h3{break-after:avoid;page-break-after:avoid}.safeguards-box,.inc,.photo-card,tr{break-inside:avoid;page-break-inside:avoid}.inc{padding-block:4mm;padding-inline:5mm;margin-block-end:2.5mm}thead{display:table-header-group}th,td{border-block-end:.5pt solid #D6D2C8}th{border-block-end:1pt solid #171614}.kv-table td{display:table-cell;inline-size:50%;vertical-align:top;border-block-end:.5pt solid #D6D2C8}.ev-st{white-space:nowrap}.photo-card img{max-block-size:105mm;object-fit:contain}.pdf-btn{background:none;color:#171614;padding:0;text-decoration:underline}footer{border-block-start:.5pt solid #D6D2C8}}
`.trim();

function formatEpisodeTag(
  lang: Lang,
  att: AttachmentMeta,
  episodeIndex: Map<string, { num: number; date: string }>
): string {
  if (!att.episodeId) return '';
  const ep = episodeIndex.get(att.episodeId);
  if (!ep) return '';
  const datePart = ep.date ? ` (${escapeHtml(ep.date)})` : '';
  return `${biHtml(lang, 'case.attachments.episodeRef')} #${ep.num}${datePart}`;
}

export function renderAnnexHtml(
  lang: Lang,
  data: OarCaseData,
  sortedIncidents: Incident[],
  attachmentBytes: Record<string, Uint8Array>
): string {
  if (data.attachments.length === 0) return '';
  const epIndex = buildEpisodeIndex(sortedIncidents);
  const numbered = data.attachments.map((att, idx) => ({ att, num: idx + 1 }));
  const photos = numbered.filter(({ att }) => att.mime === 'image/jpeg');
  const pdfs = numbered.filter(({ att }) => att.mime === 'application/pdf');
  const parts: string[] = [`<section><h2>${biHtml(lang, 'case.print.sec6')}</h2>`];

  if (photos.length > 0) {
    parts.push(`<h3>${biHtml(lang, 'case.print.photosSub')}</h3><div class="photo-grid">`);
    photos.forEach(({ att, num }) => {
      const raw = attachmentBytes[att.id];
      const title = escapeHtml(att.caption.trim() || biText(lang, 'case.attachments.untitled'));
      const epTag = formatEpisodeTag(lang, att, epIndex);
      const metaBits = [
        `${biHtml(lang, 'case.print.annexItem')} #${num}`,
        escapeHtml(att.createdAt.slice(0, 10)),
        escapeHtml(formatFileSize(att.sizeBytes)),
        epTag
      ].filter(Boolean);
      const imgTag = raw
        ? `<img src="data:image/jpeg;base64,${bytesToBase64(raw)}" alt="${title}">`
        : '';
      parts.push(
        `<figure class="photo-card">${imgTag}<figcaption><strong>${title}</strong><div class="photo-meta">${metaBits.join(' · ')}</div></figcaption></figure>`
      );
    });
    parts.push('</div>');
  }

  if (pdfs.length === 0) {
    parts.push(`<div class="blk"><strong>${biHtml(lang, 'case.print.filesSummary')}:</strong> <span class="metric-stipple summary-badge">${data.attachments.length}</span></div>`);
  }

  if (pdfs.length > 0) {
    parts.push(
      `<h3>${biHtml(lang, 'case.print.pdfsSub')}</h3><table><thead><tr>` +
        `<th>#</th><th>${biHtml(lang, 'case.print.docCol')}</th>` +
        `<th>${biHtml(lang, 'case.print.episodeCol')}</th>` +
        `<th>${biHtml(lang, 'case.print.dateCol')}</th>` +
        `<th>${biHtml(lang, 'case.print.sizeCol')}</th><th>PDF</th></tr></thead><tbody>`
    );
    pdfs.forEach(({ att, num }) => {
      const raw = attachmentBytes[att.id];
      const label = escapeHtml(
        att.caption.trim() || att.fileName || biText(lang, 'case.attachments.untitled')
      );
      const epTag = formatEpisodeTag(lang, att, epIndex) || '—';
      const dlName = safeDownloadName(att.fileName || att.caption || '', `anexo-${num}.pdf`);
      const actionCell = raw
        ? `<a class="pdf-btn" href="data:application/pdf;base64,${bytesToBase64(raw)}" download="${escapeHtml(dlName)}">${biHtml(lang, 'case.print.downloadPdf')}</a>`
        : biHtml(lang, 'case.print.pdfAttachedNote');
      parts.push(
        `<tr><td>${biHtml(lang, 'case.print.annexItem')} #${num} (PDF)</td><td>${label}</td><td>${epTag}</td>` +
          `<td>${escapeHtml(att.createdAt.slice(0, 10))}</td>` +
          `<td>${escapeHtml(formatFileSize(att.sizeBytes))}</td><td>${actionCell}</td></tr>`
      );
    });
    parts.push(
      `<tr class="summary-row"><td colspan="5">${biHtml(lang, 'case.print.filesSummary')}</td>` +
        `<td><span class="metric-stipple summary-badge">${data.attachments.length}</span></td></tr></tbody></table>`
    );
  }

  parts.push('</section>');
  return parts.join('');
}
