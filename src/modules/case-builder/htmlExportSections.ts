import { tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import type { GapAnalysis } from './gapChecker';
import { biHtml, escapeHtml } from './htmlExportParts';
import { EVIDENCE_ITEM_IDS, type Incident, type OarCaseData } from './schema';

function fieldVal(raw: string, emptyHtml: string): string {
  const trimmed = raw.trim();
  return trimmed ? escapeHtml(trimmed) : emptyHtml;
}

function optBlock(lang: Lang, key: string, raw: string): string {
  return raw.trim()
    ? `<div class="blk"><strong>${biHtml(lang, key)}:</strong><p>${escapeHtml(raw)}</p></div>`
    : '';
}

function renderKvTable(cells: string[]): string {
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 2) {
    rows.push(`<tr><td>${cells[i]}</td><td>${cells[i + 1] ?? ''}</td></tr>`);
  }
  return `<table class="kv-table"><tbody>${rows.join('')}</tbody></table>`;
}

export function renderSec1Profile(lang: Lang, data: OarCaseData, emptyHtml: string): string {
  const p = data.profile;
  const hasSafeguards =
    Boolean(p.interviewLang.trim()) ||
    p.interviewerGenderPref !== 'any' ||
    Boolean(p.vulnerabilityOrHealth.trim());

  const safeguardsHtml = hasSafeguards
    ? `<div class="safeguards-box"><div class="safeguards-title">${biHtml(lang, 'case.print.safeguardsTitle')}</div>` +
      (p.interviewLang.trim() ? `<p><strong>${biHtml(lang, 'case.profile.interviewLang')}:</strong> ${escapeHtml(p.interviewLang)}</p>` : '') +
      (p.interviewerGenderPref !== 'any' ? `<p><strong>${biHtml(lang, 'case.profile.genderPref')}:</strong> ${biHtml(lang, `case.genderPref.${p.interviewerGenderPref}`)}</p>` : '') +
      (p.vulnerabilityOrHealth.trim() ? `<p><strong>${biHtml(lang, 'case.profile.health')}:</strong> ${escapeHtml(p.vulnerabilityOrHealth)}</p>` : '') +
      `</div>`
    : '';

  const showFiling = p.docStatus !== 'none';
  const cells: string[] = [
    `<span>${biHtml(lang, 'case.profile.name')}:</span> <strong>${fieldVal(p.fullNameOrAlias, emptyHtml)}</strong>`
  ];
  if (p.chosenNameOrPronouns.trim()) {
    cells.push(`<span>${biHtml(lang, 'case.profile.chosenName')}:</span> <strong>${escapeHtml(p.chosenNameOrPronouns)}</strong>`);
  }
  cells.push(
    `<span>${biHtml(lang, 'case.profile.nationality')}:</span> <strong>${fieldVal(p.nationality, emptyHtml)}</strong>`,
    `<span>${biHtml(lang, 'case.profile.dob')}:</span> <strong>${fieldVal(p.dob, emptyHtml)}</strong>`,
    `<span>${biHtml(lang, 'case.profile.docStatus')}:</span> <strong>${biHtml(lang, `case.doc.${p.docStatus}`)}</strong>`
  );
  if (showFiling || p.nieOrExp.trim()) {
    cells.push(`<span>${biHtml(lang, 'case.profile.nie')}:</span> <strong>${fieldVal(p.nieOrExp, emptyHtml)}</strong>`);
  }
  if (showFiling || p.oarCaseNumber.trim()) {
    cells.push(`<span>${biHtml(lang, 'case.profile.oarCaseNumber')}:</span> <strong>${fieldVal(p.oarCaseNumber, emptyHtml)}</strong>`);
  }
  cells.push(
    `<span>${biHtml(lang, 'case.profile.city')}:</span> <strong>${fieldVal(p.cityInSpain, emptyHtml)}</strong>`,
    `<span>${biHtml(lang, 'case.profile.notifAddress')}:</span> <strong>${fieldVal(p.notificationAddress, emptyHtml)}</strong>`,
    `<span>${biHtml(lang, 'case.profile.entryDate')}:</span> <strong>${fieldVal(p.spainEntryDate, emptyHtml)}</strong>`
  );
  if (showFiling || p.interviewDate.trim()) {
    cells.push(`<span>${biHtml(lang, 'case.profile.interviewDate')}:</span> <strong>${fieldVal(p.interviewDate, emptyHtml)}</strong>`);
  }

  const visaBlock =
    p.hasOtherEuVisa === 'yes'
      ? `<div class="blk"><strong>${biHtml(lang, 'case.profile.schengenVisa')}:</strong><p>${p.schengenVisaCountry.trim() ? escapeHtml(p.schengenVisaCountry) : biHtml(lang, 'case.common.yes')}</p></div>`
      : p.hasOtherEuVisa === 'unset'
        ? optBlock(lang, 'case.profile.schengenVisa', p.schengenVisaCountry)
        : '';

  return (
    `<section class="is-first"><h2>${biHtml(lang, 'case.print.sec1')}</h2>${safeguardsHtml}${renderKvTable(cells)}` +
    optBlock(lang, 'case.profile.family', p.familySummary) +
    optBlock(lang, 'case.profile.travelRoute', p.travelRoute) +
    visaBlock +
    optBlock(lang, 'case.profile.delayReason', p.delayReason) +
    `</section>`
  );
}

export function renderSec2Grounds(lang: Lang, data: OarCaseData, emptyHtml: string): string {
  const g = data.grounds;
  const groundsList =
    g.categories.length === 0
      ? `<p>${emptyHtml}</p>`
      : `<ul>${g.categories.map((id) => `<li>${biHtml(lang, `case.ground.${id}`)}</li>`).join('')}</ul>`;
  const actorsList =
    g.persecutorActors.length > 0
      ? `<div class="blk"><strong>${biHtml(lang, 'case.grounds.persecutorLabel')}:</strong><ul>${g.persecutorActors.map((a) => `<li>${biHtml(lang, `case.actor.${a}`)}</li>`).join('')}</ul></div>`
      : '';
  const formsList =
    g.persecutionForms.length > 0
      ? `<div class="blk"><strong>${biHtml(lang, 'case.grounds.formsLabel')}:</strong><ul>${g.persecutionForms.map((f) => `<li>${biHtml(lang, `case.form.${f}`)}</li>`).join('')}</ul></div>`
      : '';
  const hasSogiesc =
    g.categories.includes('psg_lgtbi') &&
    (Boolean(g.sogiescTrajectory.trim()) || Boolean(g.delayedDisclosureReason.trim()));
  const sogiescBlock = hasSogiesc
    ? `<div class="blk"><strong>${biHtml(lang, 'case.print.sogiescSub')}:</strong>` +
      (g.sogiescTrajectory.trim() ? `<p><strong>${biHtml(lang, 'case.sogiesc.trajectory')}:</strong> ${escapeHtml(g.sogiescTrajectory)}</p>` : '') +
      (g.delayedDisclosureReason.trim() ? `<p><strong>${biHtml(lang, 'case.sogiesc.delayedDisclosure')}:</strong> ${escapeHtml(g.delayedDisclosureReason)}</p>` : '') +
      `</div>`
    : '';
  const protMode = g.stateProtectionTried ? biHtml(lang, `case.protection.${g.stateProtectionTried}`) : emptyHtml;

  return (
    `<section><h2>${biHtml(lang, 'case.print.sec2')}</h2>` +
    `<div class="blk"><strong>${biHtml(lang, 'case.grounds.categoriesLabel')}:</strong>${groundsList}</div>` +
    actorsList + formsList +
    optBlock(lang, 'case.grounds.surPlace', g.surPlaceDetails) +
    sogiescBlock +
    `<div class="blk"><strong>${biHtml(lang, 'case.grounds.protectionModeLabel')}:</strong> <span>${protMode}</span></div>` +
    `<div class="blk"><strong>${biHtml(lang, 'case.grounds.protectionDetails')}:</strong><p>${fieldVal(g.stateProtectionDetails, emptyHtml)}</p></div>` +
    `<div class="blk"><strong>${biHtml(lang, 'case.grounds.internalFlight')}:</strong><p>${fieldVal(g.internalFlightReason, emptyHtml)}</p></div>` +
    `<div class="blk culmination"><strong>${biHtml(lang, 'case.grounds.returnFear')}:</strong><p>${fieldVal(g.returnFearDetails, emptyHtml)}</p></div>` +
    `</section>`
  );
}

export function renderSec3Incidents(lang: Lang, sorted: Incident[], emptyHtml: string): string {
  const body =
    sorted.length === 0
      ? `<p>${emptyHtml}</p>`
      : sorted
          .map((inc, idx) => {
            const prec = escapeHtml(tEs(inc.datePrecision === 'exact' ? 'case.incidents.precisionExact' : 'case.incidents.precisionApprox'));
            const place = inc.place.trim() ? ` · ${escapeHtml(inc.place)}` : '';
            const srcKey = inc.sourceType === 'secondhand' ? 'case.incidents.sourceSecondhandPrint' : 'case.incidents.sourceFirsthandPrint';
            return (
              `<div class="inc"><div class="inc-head"><strong>#${idx + 1} · ${fieldVal(inc.date, emptyHtml)}</strong><span>(${prec})${place}</span></div>` +
              `<p class="src-line"><em>${biHtml(lang, srcKey)}</em></p>` +
              (inc.actor.trim() ? `<p><strong>${biHtml(lang, 'case.incidents.actor')}:</strong> ${escapeHtml(inc.actor)}</p>` : '') +
              `<p><strong>${biHtml(lang, 'case.incidents.facts')}:</strong> ${escapeHtml(inc.facts)}</p>` +
              (inc.witnesses.trim() ? `<p><strong>${biHtml(lang, 'case.incidents.witnesses')}:</strong> ${escapeHtml(inc.witnesses)}</p>` : '') +
              (inc.policeResponse.trim() ? `<p><strong>${biHtml(lang, 'case.incidents.police')}:</strong> ${escapeHtml(inc.policeResponse)}</p>` : '') +
              (inc.evidenceNote.trim() ? `<p><strong>${biHtml(lang, 'case.incidents.evidence')}:</strong> ${escapeHtml(inc.evidenceNote)}</p>` : '') +
              `</div>`
            );
          })
          .join('');
  return `<section><h2>${biHtml(lang, 'case.print.sec3')}</h2>${body}</section>`;
}

export function renderSec4Evidence(lang: Lang, data: OarCaseData): string {
  const marked = EVIDENCE_ITEM_IDS.filter((id) => data.evidence[id] !== 'unset').length;
  const evRows = EVIDENCE_ITEM_IDS.map(
    (id) => `<tr><td>${biHtml(lang, `case.ev.${id}`)}</td><td class="ev-st">${biHtml(lang, `case.ev.${data.evidence[id]}`)}</td></tr>`
  ).join('');
  return (
    `<section><h2>${biHtml(lang, 'case.print.sec4')}</h2>` +
    `<table><thead><tr><th>${biHtml(lang, 'case.print.docCol')}</th><th>${biHtml(lang, 'case.print.statusCol')}</th></tr></thead>` +
    `<tbody>${evRows}<tr class="summary-row"><td>${biHtml(lang, 'case.print.markedSummary')}</td>` +
    `<td><span class="metric-stipple summary-badge">${marked} / ${EVIDENCE_ITEM_IDS.length}</span></td></tr></tbody></table>` +
    optBlock(lang, 'case.print.missingEvidenceTitle', data.missingEvidenceReason) +
    optBlock(lang, 'case.evidence.notesLabel', data.evidenceNotes) +
    `</section>`
  );
}

export function renderSec5Gaps(lang: Lang, analysis: GapAnalysis): string {
  const body =
    analysis.gaps.length === 0
      ? `<p>${biHtml(lang, 'case.print.noGaps')}</p>`
      : `<ul>${analysis.gaps
          .map((g) => `<li><strong>[${escapeHtml(tEs(g.severity === 'critical' ? 'case.gap.criticalBadge' : 'case.gap.warningBadge'))}]</strong> ${biHtml(lang, g.titleKey)}</li>`)
          .join('')}</ul>`;
  return `<section><h2>${biHtml(lang, 'case.print.sec5')}</h2>${body}</section>`;
}
