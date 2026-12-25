import { describe, expect, it } from 'vitest';
import { loadDictionary } from '../src/engine/content';
import { normalizeSearchText, searchEmergencyScenarios } from '../src/engine/search';

describe('Quick Offline Emergency Search', () => {
  it('normalizes Latin accents, Cyrillic yo, and Arabic diacritics/alef forms', () => {
    expect(normalizeSearchText('Vómitos y Ácido')).toBe('vomitos y acido');
    expect(normalizeSearchText('Тёплый приём')).toBe('теплый прием');
    expect(normalizeSearchText('أزمة وإصابة')).toBe('ازمه واصابه');
  });

  it('finds exact scenarios and deep steps across all 6 languages', async () => {
    await Promise.all(['ar', 'en', 'es', 'fr', 'ru', 'uk'].map((l) => loadDictionary(l as 'ar' | 'en' | 'es' | 'fr' | 'ru' | 'uk')));

    const ruVomit = searchEmergencyScenarios('рвота', 'ru');
    expect(ruVomit[0]?.scenario.id).toBe('medical_triage');
    expect(ruVomit[0]?.stepPath).toEqual(['type', 'chips_poisoning']);

    const esVomit = searchEmergencyScenarios('vomitos', 'es');
    expect(esVomit[0]?.scenario.id).toBe('medical_triage');
    expect(esVomit[0]?.stepPath).toEqual(['type', 'chips_poisoning']);

    const enSip = searchEmergencyScenarios('SIP', 'en');
    expect(enSip.some((h) => h.scenario.id === 'docs_access' && h.stepPath.includes('chips_no_sip'))).toBe(true);

    const ukThreats = searchEmergencyScenarios('погрози', 'uk');
    expect(ukThreats.some((h) => h.scenario.id === 'police_threats')).toBe(true);

    const frNoise = searchEmergencyScenarios('bruit', 'fr');
    expect(frNoise.some((h) => h.scenario.id === 'shelter_conflict')).toBe(true);

    const arInjury = searchEmergencyScenarios('الاصابات', 'ar');
    expect(arInjury.some((h) => h.scenario.id === 'medical_injury')).toBe(true);
  });

  it('returns empty array cleanly for empty or unmatched queries', () => {
    expect(searchEmergencyScenarios('   ', 'ru')).toEqual([]);
    expect(searchEmergencyScenarios('zzzzxyznomatch', 'en')).toEqual([]);
  });
});
