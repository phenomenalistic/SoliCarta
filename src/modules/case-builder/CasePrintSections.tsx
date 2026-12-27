import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import type { CaseGrounds, CaseProfile } from './schema';

export function bi(lang: Lang, key: string): string {
  const es = tEs(key);
  return lang === 'es' ? es : `${es} / ${t(lang, key)}`;
}

interface KvItem {
  label: string;
  value: string;
}

function pairRows(items: KvItem[]): Array<[KvItem, KvItem | null]> {
  const rows: Array<[KvItem, KvItem | null]> = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push([items[i], items[i + 1] ?? null]);
  }
  return rows;
}

export function CasePrintProfileSection({
  lang,
  profile,
  emptyVal
}: {
  lang: Lang;
  profile: CaseProfile;
  emptyVal: string;
}) {
  const showSafeguards =
    Boolean(profile.interviewLang.trim()) ||
    profile.interviewerGenderPref !== 'any' ||
    Boolean(profile.vulnerabilityOrHealth.trim());

  const showFiling = profile.docStatus !== 'none';
  const items: KvItem[] = [
    { label: bi(lang, 'case.profile.name'), value: profile.fullNameOrAlias || emptyVal }
  ];
  if (profile.chosenNameOrPronouns.trim()) {
    items.push({ label: bi(lang, 'case.profile.chosenName'), value: profile.chosenNameOrPronouns });
  }
  items.push(
    { label: bi(lang, 'case.profile.nationality'), value: profile.nationality || emptyVal },
    { label: bi(lang, 'case.profile.dob'), value: profile.dob || emptyVal },
    { label: bi(lang, 'case.profile.docStatus'), value: bi(lang, `case.doc.${profile.docStatus}`) }
  );
  if (showFiling || profile.nieOrExp.trim()) {
    items.push({ label: bi(lang, 'case.profile.nie'), value: profile.nieOrExp || emptyVal });
  }
  if (showFiling || profile.oarCaseNumber.trim()) {
    items.push({ label: bi(lang, 'case.profile.oarCaseNumber'), value: profile.oarCaseNumber || emptyVal });
  }
  items.push(
    { label: bi(lang, 'case.profile.city'), value: profile.cityInSpain || emptyVal },
    { label: bi(lang, 'case.profile.notifAddress'), value: profile.notificationAddress || emptyVal },
    { label: bi(lang, 'case.profile.entryDate'), value: profile.spainEntryDate || emptyVal }
  );
  if (showFiling || profile.interviewDate.trim()) {
    items.push({ label: bi(lang, 'case.profile.interviewDate'), value: profile.interviewDate || emptyVal });
  }

  const visaText =
    profile.hasOtherEuVisa === 'yes'
      ? (profile.schengenVisaCountry.trim() || bi(lang, 'case.common.yes'))
      : profile.hasOtherEuVisa === 'unset'
        ? profile.schengenVisaCountry.trim()
        : '';

  return (
    <section className="print-section is-first">
      <h2>{bi(lang, 'case.print.sec1')}</h2>

      {showSafeguards && (
        <div className="print-safeguards">
          <div className="print-safeguards-title">{bi(lang, 'case.print.safeguardsTitle')}</div>
          {profile.interviewLang.trim() && (
            <p><strong>{bi(lang, 'case.profile.interviewLang')}:</strong> {profile.interviewLang}</p>
          )}
          {profile.interviewerGenderPref !== 'any' && (
            <p>
              <strong>{bi(lang, 'case.profile.genderPref')}:</strong>{' '}
              {bi(lang, `case.genderPref.${profile.interviewerGenderPref}`)}
            </p>
          )}
          {profile.vulnerabilityOrHealth.trim() && (
            <p><strong>{bi(lang, 'case.profile.health')}:</strong> {profile.vulnerabilityOrHealth}</p>
          )}
        </div>
      )}

      <table className="print-kv-table">
        <tbody>
          {pairRows(items).map(([left, right], idx) => (
            <tr key={idx}>
              <td><span>{left.label}:</span> <strong>{left.value}</strong></td>
              <td>{right ? <><span>{right.label}:</span> <strong>{right.value}</strong></> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {profile.familySummary.trim() && (
        <div className="print-block"><strong>{bi(lang, 'case.profile.family')}:</strong><p>{profile.familySummary}</p></div>
      )}
      {profile.travelRoute.trim() && (
        <div className="print-block"><strong>{bi(lang, 'case.profile.travelRoute')}:</strong><p>{profile.travelRoute}</p></div>
      )}
      {visaText && (
        <div className="print-block"><strong>{bi(lang, 'case.profile.schengenVisa')}:</strong><p>{visaText}</p></div>
      )}
      {profile.delayReason.trim() && (
        <div className="print-block"><strong>{bi(lang, 'case.profile.delayReason')}:</strong><p>{profile.delayReason}</p></div>
      )}
    </section>
  );
}

export function CasePrintGroundsSection({
  lang,
  grounds,
  emptyVal
}: {
  lang: Lang;
  grounds: CaseGrounds;
  emptyVal: string;
}) {
  const hasSogiesc =
    grounds.categories.includes('psg_lgtbi') &&
    (Boolean(grounds.sogiescTrajectory.trim()) || Boolean(grounds.delayedDisclosureReason.trim()));

  return (
    <section className="print-section">
      <h2>{bi(lang, 'case.print.sec2')}</h2>
      <div className="print-block">
        <strong>{bi(lang, 'case.grounds.categoriesLabel')}:</strong>
        {grounds.categories.length === 0 ? (
          <p>{emptyVal}</p>
        ) : (
          <ul className="print-list">
            {grounds.categories.map((gid) => <li key={gid}>{bi(lang, `case.ground.${gid}`)}</li>)}
          </ul>
        )}
      </div>
      {grounds.persecutorActors.length > 0 && (
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.persecutorLabel')}:</strong>
          <ul className="print-list">
            {grounds.persecutorActors.map((aid) => <li key={aid}>{bi(lang, `case.actor.${aid}`)}</li>)}
          </ul>
        </div>
      )}
      {grounds.persecutionForms.length > 0 && (
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.formsLabel')}:</strong>
          <ul className="print-list">
            {grounds.persecutionForms.map((fid) => <li key={fid}>{bi(lang, `case.form.${fid}`)}</li>)}
          </ul>
        </div>
      )}
      {grounds.surPlaceDetails.trim() && (
        <div className="print-block"><strong>{bi(lang, 'case.grounds.surPlace')}:</strong><p>{grounds.surPlaceDetails}</p></div>
      )}
      {hasSogiesc && (
        <div className="print-block">
          <strong>{bi(lang, 'case.print.sogiescSub')}:</strong>
          {grounds.sogiescTrajectory.trim() && (
            <p><strong>{bi(lang, 'case.sogiesc.trajectory')}:</strong> {grounds.sogiescTrajectory}</p>
          )}
          {grounds.delayedDisclosureReason.trim() && (
            <p><strong>{bi(lang, 'case.sogiesc.delayedDisclosure')}:</strong> {grounds.delayedDisclosureReason}</p>
          )}
        </div>
      )}
      <div className="print-block">
        <strong>{bi(lang, 'case.grounds.protectionModeLabel')}:</strong>{' '}
        <span>{grounds.stateProtectionTried ? bi(lang, `case.protection.${grounds.stateProtectionTried}`) : emptyVal}</span>
      </div>
      <div className="print-block"><strong>{bi(lang, 'case.grounds.protectionDetails')}:</strong><p>{grounds.stateProtectionDetails || emptyVal}</p></div>
      <div className="print-block"><strong>{bi(lang, 'case.grounds.internalFlight')}:</strong><p>{grounds.internalFlightReason || emptyVal}</p></div>
      <div className="print-block print-culmination">
        <strong>{bi(lang, 'case.grounds.returnFear')}:</strong>
        <p>{grounds.returnFearDetails || emptyVal}</p>
      </div>
    </section>
  );
}
