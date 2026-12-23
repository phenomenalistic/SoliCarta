import medicalRaw from '../../content/scenarios/medical.json';
import policeRaw from '../../content/scenarios/police.json';
import shelterRaw from '../../content/scenarios/shelter.json';
import repliesRaw from '../../content/officer_replies.json';
import esDict from '../../content/i18n/es.json';
import ruDict from '../../content/i18n/ru.json';
import enDict from '../../content/i18n/en.json';
import {
  ScenarioSchema,
  OfficerReplySchema,
  type Scenario,
  type OfficerReply,
  type Lang
} from './schema';

export const DICTIONARIES: Record<Lang, Record<string, string>> = {
  es: esDict,
  ru: ruDict,
  en: enDict
};

export const SCENARIOS: Scenario[] = [medicalRaw, policeRaw, shelterRaw].map((s) =>
  ScenarioSchema.parse(s)
);

export const OFFICER_REPLIES: OfficerReply[] = repliesRaw.map((r) =>
  OfficerReplySchema.parse(r)
);

export function t(lang: Lang, key: string): string {
  return DICTIONARIES[lang][key] ?? DICTIONARIES.es[key] ?? key;
}

export function tEs(key: string): string {
  return DICTIONARIES.es[key] ?? key;
}
