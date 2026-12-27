import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { ProfileRouteSafeguards } from './ProfileRouteSafeguards';
import { DOC_STATUS_IDS, type CaseProfile, type DocStatus } from './schema';

interface Props {
  lang: Lang;
  profile: CaseProfile;
  onChange: (next: CaseProfile) => void;
}

export function StepProfile({ lang, profile, onChange }: Props) {
  const patch = <K extends keyof CaseProfile>(key: K, value: CaseProfile[K]) => {
    onChange({ ...profile, [key]: value });
  };
  const showFilingFields = profile.docStatus !== 'none';

  return (
    <div className="case-step-section">
      <h2 className="case-step-title">{t(lang, 'case.profile.title')}</h2>
      <p className="case-step-hint">{t(lang, 'case.profile.hint')}</p>

      <div className="case-form-grid">
        <h3 className="case-subhead is-first">{t(lang, 'case.profile.secIdentity')}</h3>

        <label className="case-field">
          <span>{t(lang, 'case.profile.name')}</span>
          <input
            value={profile.fullNameOrAlias}
            onChange={(e) => patch('fullNameOrAlias', e.target.value)}
            placeholder={t(lang, 'case.profile.namePh')}
          />
        </label>

        <label className="case-field">
          <span>{t(lang, 'case.profile.chosenName')}</span>
          <input
            value={profile.chosenNameOrPronouns}
            onChange={(e) => patch('chosenNameOrPronouns', e.target.value)}
            placeholder={t(lang, 'case.profile.chosenNamePh')}
          />
        </label>

        <div className="case-form-row">
          <label className="case-field">
            <span>{t(lang, 'case.profile.nationality')} *</span>
            <input
              value={profile.nationality}
              onChange={(e) => patch('nationality', e.target.value)}
              placeholder={t(lang, 'case.profile.nationalityPh')}
            />
          </label>
          <label className="case-field">
            <span>{t(lang, 'case.profile.dob')}</span>
            <input
              type="date"
              value={profile.dob}
              onChange={(e) => patch('dob', e.target.value)}
            />
          </label>
        </div>

        <fieldset className="case-fieldset">
          <legend>{t(lang, 'case.profile.docStatus')}</legend>
          <div className="seg-stack">
            {DOC_STATUS_IDS.map((status: DocStatus) => {
              const active = profile.docStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  className={`seg-stack-btn ${active ? 'is-selected' : ''}`.trim()}
                  aria-pressed={active}
                  onClick={() => patch('docStatus', status)}
                >
                  {t(lang, `case.doc.${status}`)}
                </button>
              );
            })}
          </div>
        </fieldset>

        {showFilingFields && (
          <div className="case-form-row">
            <label className="case-field">
              <span>{t(lang, 'case.profile.nie')}</span>
              <input
                value={profile.nieOrExp}
                onChange={(e) => patch('nieOrExp', e.target.value)}
                placeholder="Y1234567X"
              />
            </label>
            <label className="case-field">
              <span>{t(lang, 'case.profile.oarCaseNumber')}</span>
              <input
                value={profile.oarCaseNumber}
                onChange={(e) => patch('oarCaseNumber', e.target.value)}
                placeholder="2026/001234"
              />
            </label>
          </div>
        )}

        <label className="case-field">
          <span>{t(lang, 'case.profile.city')}</span>
          <input
            value={profile.cityInSpain}
            onChange={(e) => patch('cityInSpain', e.target.value)}
          />
        </label>

        <label className="case-field">
          <span>{t(lang, 'case.profile.notifAddress')}</span>
          <input
            value={profile.notificationAddress}
            onChange={(e) => patch('notificationAddress', e.target.value)}
            placeholder={t(lang, 'case.profile.notifAddressPh')}
          />
        </label>

        <label className="case-field">
          <span>{t(lang, 'case.profile.family')}</span>
          <textarea
            rows={3}
            value={profile.familySummary}
            onChange={(e) => patch('familySummary', e.target.value)}
            placeholder={t(lang, 'case.profile.familyPh')}
          />
        </label>

        <ProfileRouteSafeguards lang={lang} profile={profile} onPatch={patch} />
      </div>
    </div>
  );
}
