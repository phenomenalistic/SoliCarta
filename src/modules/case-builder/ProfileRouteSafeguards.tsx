import { t } from '../../engine/content';
import type { Lang } from '../../engine/schema';
import { EditorialSection } from './EditorialSection';
import { parsePartialDateMs } from './gapChecker';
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

const DAY_MS = 24 * 60 * 60 * 1000;

export function ProfileRouteSafeguards({ lang, profile, onPatch }: Props) {
  const showVisaCountry =
    profile.hasOtherEuVisa === 'yes' ||
    (profile.hasOtherEuVisa === 'unset' && Boolean(profile.schengenVisaCountry.trim()));

  const entryMs = parsePartialDateMs(profile.spainEntryDate);
  const showDelayReason =
    Boolean(profile.delayReason.trim()) ||
    (entryMs !== null && Date.now() - entryMs > 30 * DAY_MS);

  const optionalLabel = t(lang, 'case.common.optional');

  return (
    <>
      <EditorialSection
        title={t(lang, 'case.profile.secFamilyRoute')}
        optionalLabel={optionalLabel}
      >
        <label className="case-field">
          <span>{t(lang, 'case.profile.family')}</span>
          <textarea
            rows={3}
            value={profile.familySummary}
            onChange={(e) => onPatch('familySummary', e.target.value)}
            placeholder={t(lang, 'case.profile.familyPh')}
          />
        </label>

        <label className="case-field">
          <span>{t(lang, 'case.profile.travelRoute')}</span>
          <textarea
            rows={3}
            value={profile.travelRoute}
            onChange={(e) => onPatch('travelRoute', e.target.value)}
            placeholder={t(lang, 'case.profile.travelRoutePh')}
          />
        </label>

        <fieldset id="field-eu-visa" className="case-fieldset">
          <legend>{t(lang, 'case.profile.otherEuVisaQuestion')}</legend>
          <div
            className="seg-matrix cols-2"
            role="group"
            aria-label={t(lang, 'case.profile.otherEuVisaQuestion')}
          >
            <button
              type="button"
              className={`seg-cell ${profile.hasOtherEuVisa === 'no' ? 'is-active' : ''}`.trim()}
              aria-pressed={profile.hasOtherEuVisa === 'no'}
              onClick={() => onPatch('hasOtherEuVisa', 'no')}
            >
              {t(lang, 'case.common.no')}
            </button>
            <button
              type="button"
              className={`seg-cell ${profile.hasOtherEuVisa === 'yes' ? 'is-active' : ''}`.trim()}
              aria-pressed={profile.hasOtherEuVisa === 'yes'}
              onClick={() => onPatch('hasOtherEuVisa', 'yes')}
            >
              {t(lang, 'case.common.yes')}
            </button>
          </div>
          <p className="field-micro-hint">{t(lang, 'case.profile.otherEuVisaHint')}</p>
        </fieldset>

        {showVisaCountry && (
          <label className="case-field">
            <span>{t(lang, 'case.profile.schengenVisa')}</span>
            <input
              value={profile.schengenVisaCountry}
              onChange={(e) => onPatch('schengenVisaCountry', e.target.value)}
              placeholder={t(lang, 'case.profile.schengenVisaPh')}
            />
          </label>
        )}

        <label className="case-field">
          <span>{t(lang, 'case.profile.entryDate')}</span>
          <input
            id="field-entry-date"
            type="date"
            value={profile.spainEntryDate}
            onChange={(e) => onPatch('spainEntryDate', e.target.value)}
          />
        </label>

        {showDelayReason && (
          <label className="case-field">
            <span>{t(lang, 'case.profile.delayReason')}</span>
            <textarea
              id="field-delay-reason"
              rows={3}
              value={profile.delayReason}
              onChange={(e) => onPatch('delayReason', e.target.value)}
              placeholder={t(lang, 'case.profile.delayReasonPh')}
            />
          </label>
        )}
      </EditorialSection>

      <EditorialSection
        title={t(lang, 'case.profile.secInterviewHealth')}
        optionalLabel={optionalLabel}
      >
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
          <p className="field-micro-hint">{t(lang, 'case.profile.genderPrefNote')}</p>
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
      </EditorialSection>
    </>
  );
}
