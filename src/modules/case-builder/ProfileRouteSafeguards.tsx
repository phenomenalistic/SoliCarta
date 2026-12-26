import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import {
  INTERVIEWER_GENDER_PREFS,
  type CaseProfile,
  type InterviewerGenderPref
} from './schema';

interface Props {
  lang: Lang;
  profile: CaseProfile;
  onPatch: <K extends keyof CaseProfile>(key: K, value: CaseProfile[K]) => void;
}

export function ProfileRouteSafeguards({ lang, profile, onPatch }: Props) {
  return (
    <>
      <h3 className="case-subhead">{t(lang, 'case.profile.secRoute')}</h3>

      <label className="case-field">
        <span>{t(lang, 'case.profile.travelRoute')}</span>
        <textarea
          rows={3}
          value={profile.travelRoute}
          onChange={(e) => onPatch('travelRoute', e.target.value)}
          placeholder={t(lang, 'case.profile.travelRoutePh')}
        />
      </label>

      <label className="case-field">
        <span>{t(lang, 'case.profile.schengenVisa')}</span>
        <input
          value={profile.schengenVisaCountry}
          onChange={(e) => onPatch('schengenVisaCountry', e.target.value)}
          placeholder={t(lang, 'case.profile.schengenVisaPh')}
        />
      </label>

      <div className="case-form-row">
        <label className="case-field">
          <span>{t(lang, 'case.profile.entryDate')}</span>
          <input
            type="date"
            value={profile.spainEntryDate}
            onChange={(e) => onPatch('spainEntryDate', e.target.value)}
          />
        </label>
        <label className="case-field">
          <span>{t(lang, 'case.profile.interviewDate')}</span>
          <input
            type="date"
            value={profile.interviewDate}
            onChange={(e) => onPatch('interviewDate', e.target.value)}
          />
        </label>
      </div>

      <label className="case-field">
        <span>{t(lang, 'case.profile.delayReason')}</span>
        <textarea
          rows={3}
          value={profile.delayReason}
          onChange={(e) => onPatch('delayReason', e.target.value)}
          placeholder={t(lang, 'case.profile.delayReasonPh')}
        />
      </label>

      <h3 className="case-subhead">{t(lang, 'case.profile.secSafeguards')}</h3>

      <label className="case-field">
        <span>{t(lang, 'case.profile.interviewLang')}</span>
        <input
          value={profile.interviewLang}
          onChange={(e) => onPatch('interviewLang', e.target.value)}
          placeholder={t(lang, 'case.profile.interviewLangPh')}
        />
      </label>

      <fieldset className="case-fieldset">
        <legend>{t(lang, 'case.profile.genderPref')}</legend>
        <div className="seg-matrix cols-3" role="group" aria-label={t(lang, 'case.profile.genderPref')}>
          {INTERVIEWER_GENDER_PREFS.map((pref: InterviewerGenderPref) => {
            const active = profile.interviewerGenderPref === pref;
            return (
              <button
                key={pref}
                type="button"
                className={`seg-cell ${active ? 'is-active' : ''}`.trim()}
                aria-pressed={active}
                onClick={() => onPatch('interviewerGenderPref', pref)}
              >
                {t(lang, `case.genderPref.${pref}`)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="case-field">
        <span>{t(lang, 'case.profile.health')}</span>
        <textarea
          rows={3}
          value={profile.vulnerabilityOrHealth}
          onChange={(e) => onPatch('vulnerabilityOrHealth', e.target.value)}
          placeholder={t(lang, 'case.profile.healthPh')}
        />
      </label>
    </>
  );
}
