import { t, tEs } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import type { CaseGrounds, CaseProfile } from './schema';

export function bi(lang: Lang, key: string): string {
  const es = tEs(key);
  return lang === 'es' ? es : `${es} / ${t(lang, key)}`;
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

  return (
    <section className="print-section">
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

      <div className="print-grid">
        <div><span>{bi(lang, 'case.profile.name')}:</span> <strong>{profile.fullNameOrAlias || emptyVal}</strong></div>
        {profile.chosenNameOrPronouns.trim() && (
          <div><span>{bi(lang, 'case.profile.chosenName')}:</span> <strong>{profile.chosenNameOrPronouns}</strong></div>
        )}
        <div><span>{bi(lang, 'case.profile.nationality')}:</span> <strong>{profile.nationality || emptyVal}</strong></div>
        <div><span>{bi(lang, 'case.profile.dob')}:</span> <strong>{profile.dob || emptyVal}</strong></div>
        <div><span>{bi(lang, 'case.profile.docStatus')}:</span> <strong>{bi(lang, `case.doc.${profile.docStatus}`)}</strong></div>
        <div><span>{bi(lang, 'case.profile.nie')}:</span> <strong>{profile.nieOrExp || emptyVal}</strong></div>
        <div><span>{bi(lang, 'case.profile.city')}:</span> <strong>{profile.cityInSpain || emptyVal}</strong></div>
        <div><span>{bi(lang, 'case.profile.notifAddress')}:</span> <strong>{profile.notificationAddress || emptyVal}</strong></div>
        <div><span>{bi(lang, 'case.profile.entryDate')}:</span> <strong>{profile.spainEntryDate || emptyVal}</strong></div>
        <div><span>{bi(lang, 'case.profile.interviewDate')}:</span> <strong>{profile.interviewDate || emptyVal}</strong></div>
      </div>

      {profile.familySummary.trim() && (
        <div className="print-block">
          <strong>{bi(lang, 'case.profile.family')}:</strong>
          <p>{profile.familySummary}</p>
        </div>
      )}
      {profile.travelRoute.trim() && (
        <div className="print-block">
          <strong>{bi(lang, 'case.profile.travelRoute')}:</strong>
          <p>{profile.travelRoute}</p>
        </div>
      )}
      {profile.schengenVisaCountry.trim() && (
        <div className="print-block">
          <strong>{bi(lang, 'case.profile.schengenVisa')}:</strong>
          <p>{profile.schengenVisaCountry}</p>
        </div>
      )}
      {profile.delayReason.trim() && (
        <div className="print-block">
          <strong>{bi(lang, 'case.profile.delayReason')}:</strong>
          <p>{profile.delayReason}</p>
        </div>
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
    Boolean(grounds.sogiescTrajectory.trim()) || Boolean(grounds.delayedDisclosureReason.trim());

  return (
    <section className="print-section">
      <h2>{bi(lang, 'case.print.sec2')}</h2>
      <div className="print-block">
        <strong>{bi(lang, 'case.grounds.categoriesLabel')}:</strong>
        {grounds.categories.length === 0 ? (
          <p>{emptyVal}</p>
        ) : (
          <ul className="print-list">
            {grounds.categories.map((gid) => (
              <li key={gid}>{bi(lang, `case.ground.${gid}`)}</li>
            ))}
          </ul>
        )}
      </div>
      {grounds.persecutorActors.length > 0 && (
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.persecutorLabel')}:</strong>
          <ul className="print-list">
            {grounds.persecutorActors.map((aid) => (
              <li key={aid}>{bi(lang, `case.actor.${aid}`)}</li>
            ))}
          </ul>
        </div>
      )}
      {grounds.persecutionForms.length > 0 && (
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.formsLabel')}:</strong>
          <ul className="print-list">
            {grounds.persecutionForms.map((fid) => (
              <li key={fid}>{bi(lang, `case.form.${fid}`)}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="print-block">
        <strong>{bi(lang, 'case.grounds.returnFear')}:</strong>
        <p>{grounds.returnFearDetails || emptyVal}</p>
      </div>
      {grounds.surPlaceDetails.trim() && (
        <div className="print-block">
          <strong>{bi(lang, 'case.grounds.surPlace')}:</strong>
          <p>{grounds.surPlaceDetails}</p>
        </div>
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
        <span>
          {grounds.stateProtectionTried
            ? bi(lang, `case.protection.${grounds.stateProtectionTried}`)
            : emptyVal}
        </span>
      </div>
      <div className="print-block">
        <strong>{bi(lang, 'case.grounds.protectionDetails')}:</strong>
        <p>{grounds.stateProtectionDetails || emptyVal}</p>
      </div>
      <div className="print-block">
        <strong>{bi(lang, 'case.grounds.internalFlight')}:</strong>
        <p>{grounds.internalFlightReason || emptyVal}</p>
      </div>
    </section>
  );
}
