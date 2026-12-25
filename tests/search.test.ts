import { describe, expect, it } from 'vitest';
import { loadDictionary } from '../src/engine/content';
import type { Lang } from '../src/engine/schema';
import { normalizeSearchText, searchEmergencyScenarios } from '../src/engine/search';

describe('Quick Offline Emergency Search', () => {
  it('normalizes Latin accents, Cyrillic yo, and Arabic diacritics/alef forms', () => {
    expect(normalizeSearchText('Vómitos y Ácido')).toBe('vomitos y acido');
    expect(normalizeSearchText('Тёплый приём')).toBe('теплый прием');
    expect(normalizeSearchText('أزمة وإصابة')).toBe('ازمه واصابه');
  });

  it('finds exact scenarios and deep branches for everyday words across all 6 languages', async () => {
    await Promise.all((['ar', 'en', 'es', 'fr', 'ru', 'uk'] as Lang[]).map((l) => loadDictionary(l)));

    const cases: Array<[Lang, string, string, string]> = [
      // RU everyday words
      ['ru', 'рвота', 'medical_triage', 'chips_poisoning'],
      ['ru', 'зуб', 'medical_triage', 'chips_dental'],
      ['ru', 'инсулин', 'medical_triage', 'chips_chronic_meds'],
      ['ru', 'вич', 'medical_triage', 'chips_chronic_meds'],
      ['ru', 'аллергия', 'medical_triage', 'chips_allergy'],
      ['ru', 'украли', 'police_threats', 'chips_theft'],
      ['ru', 'прописка', 'docs_access', 'chips_empadronamiento'],
      ['ru', 'банк', 'docs_access', 'chips_bank'],
      ['ru', 'метро', 'docs_access', 'chips_work_transit'],
      ['ru', 'поликлиника', 'docs_access', 'chips_health_center'],
      ['ru', 'выселение', 'shelter_conflict', 'chips_staff_transfer'],
      // EN everyday words
      ['en', 'tooth', 'medical_triage', 'chips_dental'],
      ['en', 'insulin', 'medical_triage', 'chips_chronic_meds'],
      ['en', 'hiv', 'medical_triage', 'chips_chronic_meds'],
      ['en', 'allergy', 'medical_triage', 'chips_allergy'],
      ['en', 'stolen', 'police_threats', 'chips_theft'],
      ['en', 'empadronamiento', 'docs_access', 'chips_empadronamiento'],
      ['en', 'bank', 'docs_access', 'chips_bank'],
      ['en', 'metro', 'docs_access', 'chips_work_transit'],
      ['en', 'SIP', 'docs_access', 'chips_no_sip'],
      // ES everyday words
      ['es', 'vomitos', 'medical_triage', 'chips_poisoning'],
      ['es', 'diente', 'medical_triage', 'chips_dental'],
      ['es', 'insulina', 'medical_triage', 'chips_chronic_meds'],
      ['es', 'alergia', 'medical_triage', 'chips_allergy'],
      ['es', 'robo', 'police_threats', 'chips_theft'],
      ['es', 'padron', 'docs_access', 'chips_empadronamiento'],
      ['es', 'banco', 'docs_access', 'chips_bank'],
      ['es', 'metro', 'docs_access', 'chips_work_transit'],
      // UK everyday words
      ['uk', 'зуб', 'medical_triage', 'chips_dental'],
      ['uk', 'інсулін', 'medical_triage', 'chips_chronic_meds'],
      ['uk', 'віл', 'medical_triage', 'chips_chronic_meds'],
      ['uk', 'алергія', 'medical_triage', 'chips_allergy'],
      ['uk', 'вкрали', 'police_threats', 'chips_theft'],
      ['uk', 'прописка', 'docs_access', 'chips_empadronamiento'],
      ['uk', 'банк', 'docs_access', 'chips_bank'],
      ['uk', 'метро', 'docs_access', 'chips_work_transit'],
      // FR everyday words
      ['fr', 'dent', 'medical_triage', 'chips_dental'],
      ['fr', 'insuline', 'medical_triage', 'chips_chronic_meds'],
      ['fr', 'allergie', 'medical_triage', 'chips_allergy'],
      ['fr', 'vol', 'police_threats', 'chips_theft'],
      ['fr', 'mairie', 'docs_access', 'chips_empadronamiento'],
      ['fr', 'banque', 'docs_access', 'chips_bank'],
      ['fr', 'metro', 'docs_access', 'chips_work_transit'],
      ['fr', 'bruit', 'shelter_conflict', 'chips_noise'],
      // AR everyday words
      ['ar', 'اسنان', 'medical_triage', 'chips_dental'],
      ['ar', 'انسولين', 'medical_triage', 'chips_chronic_meds'],
      ['ar', 'حساسية', 'medical_triage', 'chips_allergy'],
      ['ar', 'سرقة', 'police_threats', 'chips_theft'],
      ['ar', 'بلدية', 'docs_access', 'chips_empadronamiento'],
      ['ar', 'بنك', 'docs_access', 'chips_bank'],
      ['ar', 'مترو', 'docs_access', 'chips_work_transit'],
      ['ar', 'الاصابات', 'medical_injury', 'type']
    ];

    for (const [lang, q, expectedScenario, expectedStep] of cases) {
      const hits = searchEmergencyScenarios(q, lang);
      const topHits = hits.slice(0, 2);
      const matched = topHits.find(
        (h) => h.scenario.id === expectedScenario && h.stepPath.includes(expectedStep)
      );
      expect(
        matched,
        `Expected (${lang}) "${q}" -> ${expectedScenario}/${expectedStep}, got: ${hits
          .map((h) => `${h.scenario.id}:${h.stepPath.join('/')}`)
          .join(', ')}`
      ).toBeDefined();
    }

    // Cross-language Spanish term fallback from non-ES interfaces
    const ruFlemon = searchEmergencyScenarios('flemon', 'ru');
    expect(ruFlemon[0]?.scenario.id).toBe('medical_triage');
    expect(ruFlemon[0]?.stepPath).toEqual(['type', 'chips_dental']);

    const enPadron = searchEmergencyScenarios('empadronamiento', 'en');
    expect(enPadron[0]?.scenario.id).toBe('docs_access');
    expect(enPadron[0]?.stepPath).toEqual(['type', 'chips_empadronamiento']);
  });

  it('returns empty array cleanly for empty or unmatched queries', () => {
    expect(searchEmergencyScenarios('   ', 'ru')).toEqual([]);
    expect(searchEmergencyScenarios('zzzzxyznomatch', 'en')).toEqual([]);
  });
});
