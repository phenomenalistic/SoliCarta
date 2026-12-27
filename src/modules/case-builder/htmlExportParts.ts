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
body{margin:0;padding:20px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#171614;background:#F5F3EE;line-height:1.48;font-size:15px}
.toolbar{max-inline-size:860px;margin:0 auto 16px;padding:12px 16px;background:#171614;color:#F5F3EE;border-radius:2px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.toolbar-note{font-size:13px;color:#F5F3EE}
.print-btn{background:#FFFFFF;color:#171614;border:1px solid #FFFFFF;border-radius:2px;padding:9px 16px;font-size:14px;font-weight:700;cursor:pointer}
.sheet{max-inline-size:860px;margin:0 auto;background:#FFFFFF;padding:24px;border-radius:2px;border:1px solid #D6D2C8}
.doc-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px;background:#F5F3EE;padding:14px 16px;border-block-end:2px solid #171614;margin-block-end:18px;overflow-wrap:anywhere}
.brand{font-size:11px;font-weight:700;color:#171614;letter-spacing:.08em;text-transform:uppercase}
h1{margin:4px 0 2px;font-size:20px;color:#171614}
.doc-sub{margin:0;font-size:14px;color:#5C5851}
.doc-meta{text-align:end;font-size:12px;color:#5C5851;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
section{margin-block-end:18px;break-inside:auto}
h2{font-size:15.5px;color:#171614;margin:0 0 8px;padding-block-end:5px;border-block-end:1px solid #D6D2C8;break-after:avoid}
h3{font-size:13.5px;color:#171614;margin:12px 0 8px;break-after:avoid}
.safeguards-box{border:1px solid #171614;background:#EFECE6;border-radius:2px;padding:12px 14px;margin-block-end:14px;break-inside:avoid;page-break-inside:avoid}
.safeguards-title{font-weight:700;color:#171614;margin-block-end:4px}
.safeguards-box p{margin:3px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
.kv-table{inline-size:100%;border-collapse:collapse;table-layout:fixed;margin-block-end:10px}
.kv-table td{inline-size:50%;border:none;border-block-end:1px solid #ECE8DF;padding:5px 10px 5px 0;font-size:13.5px;vertical-align:top;overflow-wrap:anywhere}
.kv-table span{color:#5C5851;font-size:13px}
.blk{margin-block:8px;break-inside:auto}
.blk p,.inc p{margin:3px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
.src-line{font-size:13px;color:#5C5851}
ul{margin:4px 0;padding-inline-start:20px}
.inc{border:1px solid #D6D2C8;border-radius:2px;padding:10px 12px;margin-block-end:10px;break-inside:avoid;page-break-inside:avoid}
.inc-head{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;border-block-end:1px solid #D6D2C8;padding-block-end:4px;margin-block-end:6px}
table{inline-size:100%;border-collapse:collapse;margin-block:6px}
thead{display:table-header-group}
tr{break-inside:avoid;page-break-inside:avoid}
th,td{border:1px solid #D6D2C8;padding:6px 8px;font-size:13.5px;text-align:start;vertical-align:top}
th{background:#F5F3EE;color:#171614;font-weight:700}
.ev-st{font-weight:700;white-space:nowrap}
.photo-grid{display:flex;flex-direction:column;gap:14px}
.photo-card{margin:0;border:1px solid #D6D2C8;border-radius:2px;padding:10px;break-inside:avoid;page-break-inside:avoid}
.photo-card img{display:block;max-inline-size:100%;max-block-size:520px;object-fit:contain;margin:0 auto 8px;background:#F5F3EE}
.photo-card figcaption{font-size:13px;color:#171614}
.photo-meta{color:#5C5851;font-size:12px;margin-block-start:3px;font-variant-numeric:tabular-nums}
.pdf-btn{display:inline-block;background:#171614;color:#FFFFFF;text-decoration:none;padding:6px 12px;border-radius:2px;font-size:12.5px;font-weight:700;white-space:nowrap}
footer{margin-block-start:18px;padding-block-start:8px;border-block-start:1px solid #D6D2C8;font-size:12px;color:#5C5851}
.foot-brand{font-weight:700;color:#171614;margin-block-end:3px;letter-spacing:.04em}
@media (max-width:600px){body{padding:10px}.sheet{padding:16px}.doc-head{flex-direction:column;gap:8px;padding:12px}.doc-meta{text-align:start}.ev-st{white-space:normal}.kv-table td{display:block;inline-size:100%;padding:4px 0}}
@media print{@page{size:A4 portrait;margin:15mm}body{background:#FFFFFF;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.no-print{display:none!important}.sheet{max-inline-size:none;border:none;padding:0;border-radius:0}section,.blk{break-inside:auto}h2,h3{break-after:avoid}.safeguards-box,.inc,.photo-card,tr{break-inside:avoid;page-break-inside:avoid}thead{display:table-header-group}.kv-table td{display:table-cell;inline-size:50%;vertical-align:top}.ev-st{white-space:nowrap}.photo-card img{max-block-size:110mm;object-fit:contain}.pdf-btn{background:none;color:#171614;padding:0;text-decoration:underline}}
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
    parts.push('</tbody></table>');
  }

  parts.push('</section>');
  return parts.join('');
}
