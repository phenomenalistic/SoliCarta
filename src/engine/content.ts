import medicalTriageRaw from '../../content/scenarios/medical_triage.json';
import medicalInjuryRaw from '../../content/scenarios/medical_injury.json';
import policeThreatsRaw from '../../content/scenarios/police_threats.json';
import policeHateRaw from '../../content/scenarios/police_hate.json';
import shelterConflictRaw from '../../content/scenarios/shelter_conflict.json';
import docsAccessRaw from '../../content/scenarios/docs_access.json';
import bridgeRaw from '../../content/bridge.json';
import repliesRaw from '../../content/officer_replies.json';
import esDict from '../../content/i18n/es.json';
import ruDict from '../../content/i18n/ru.json';
import enDict from '../../content/i18n/en.json';
import {
  BridgeConfigSchema,
  OfficerReplySchema,
  ScenarioSchema,
  type BridgeConfig,
  type Lang,
  type OfficerReply,
  type Scenario
} from './schema';

export const DICTIONARIES: Record<Lang, Record<string, string>> = {
  es: esDict,
  ru: ruDict,
  en: enDict
};

export const SCENARIOS: Scenario[] = [
  medicalTriageRaw,
  medicalInjuryRaw,
  policeThreatsRaw,
  policeHateRaw,
  shelterConflictRaw,
  docsAccessRaw
].map((s) => ScenarioSchema.parse(s));

export const BRIDGE_CONFIG: BridgeConfig = BridgeConfigSchema.parse(bridgeRaw);

export const OFFICER_REPLIES: OfficerReply[] = repliesRaw.map((r) =>
  OfficerReplySchema.parse(r)
);

export function t(lang: Lang, key: string): string {
  return DICTIONARIES[lang][key] ?? DICTIONARIES.es[key] ?? key;
}

export function tEs(key: string): string {
  return DICTIONARIES.es[key] ?? key;
}
