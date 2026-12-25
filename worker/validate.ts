import type { SanitizedEvent } from './types';

export const MAX_BATCH_EVENTS = 30;
const MAX_PAST_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FUTURE_MS = 5 * 60 * 1000;

const ALLOWED_EVENTS = new Set<SanitizedEvent['event']>([
  'app_open',
  'scenario_start',
  'card_shown',
  'officer_reply',
  'feedback',
  'case_export'
]);

const ALLOWED_MODULES = new Set<SanitizedEvent['module']>(['emergency', 'case']);
const ALLOWED_LANGS = new Set(['en', 'es', 'ru', 'uk', 'ar', 'fr']);
const ALLOWED_SCENARIO_CARDS: Record<string, ReadonlySet<string>> = {
  medical_triage: new Set([
    'card_acute',
    'card_allergy',
    'card_pregnancy',
    'card_poisoning',
    'card_fever',
    'card_chronic_meds',
    'card_dental',
    'card_mental'
  ]),
  medical_injury: new Set(['card_injury', 'card_accident', 'card_sexual']),
  police_threats: new Set([
    'card_assault',
    'card_threats',
    'card_domestic',
    'card_theft',
    'card_id_check'
  ]),
  police_hate: new Set(['card_hate', 'card_housing_discrim', 'card_health_discrim']),
  shelter_conflict: new Set([
    'card_intimidation',
    'card_noise',
    'card_conditions',
    'card_staff_transfer'
  ]),
  docs_access: new Set([
    'card_no_sip',
    'card_health_center',
    'card_asylum_doc',
    'card_empadronamiento',
    'card_bank',
    'card_work_transit'
  ])
};
const ALLOWED_BRIDGE_RECIPIENTS = new Set(['medical', 'police', 'shelter', 'office']);
const ALLOWED_BRIDGE_URGENCIES = new Set(['critical', 'high', 'medium']);
const ALLOWED_FEEDBACK = new Set(['yes', 'partial', 'no']);
const ALLOWED_REPLIES = new Set([
  'show_id',
  'wait_triage',
  'follow_me',
  'call_interpreter',
  'need_report',
  'urgent_now'
]);

const SCENARIO_TAG_RE = /^[a-z0-9_]+(?::[a-z0-9_]+){0,2}$/;
const STEP_ID_RE = /^[a-z0-9_:-]{1,40}$/;
const SEMVER_RE = /^\d{1,2}\.\d{1,2}\.\d{1,2}$/;

function sanitizeScenarioId(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 64) return '';
  if (!SCENARIO_TAG_RE.test(raw)) return '';
  const parts = raw.split(':');
  const [root, sub, sub2] = parts;
  if (root === 'bridge') {
    if (parts.length === 1) return raw;
    if (parts.length === 3 && ALLOWED_BRIDGE_RECIPIENTS.has(sub) && ALLOWED_BRIDGE_URGENCIES.has(sub2)) {
      return raw;
    }
    return '';
  }
  const cards = ALLOWED_SCENARIO_CARDS[root];
  if (!cards) return '';
  if (parts.length === 1) return raw;
  if (parts.length === 2 && cards.has(sub)) return raw;
  return '';
}

function sanitizeTimestamp(raw: unknown, nowMs: number): string {
  if (typeof raw === 'string' && raw.length <= 36) {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed) && parsed >= nowMs - MAX_PAST_MS && parsed <= nowMs + MAX_FUTURE_MS) {
      return new Date(parsed).toISOString();
    }
  }
  return new Date(nowMs).toISOString();
}

export function sanitizeEvents(
  payload: unknown,
  nowMs = Date.now()
): { ok: true; events: SanitizedEvent[]; rawCount: number } | { ok: false } {
  if (!payload || typeof payload !== 'object' || !Array.isArray((payload as { events?: unknown }).events)) {
    return { ok: false };
  }
  const rawList = (payload as { events: unknown[] }).events.slice(0, MAX_BATCH_EVENTS);
  const clean: SanitizedEvent[] = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const event =
      typeof rec.event === 'string' && ALLOWED_EVENTS.has(rec.event as SanitizedEvent['event'])
        ? (rec.event as SanitizedEvent['event'])
        : null;
    if (!event) continue;

    const module =
      typeof rec.module === 'string' && ALLOWED_MODULES.has(rec.module as SanitizedEvent['module'])
        ? (rec.module as SanitizedEvent['module'])
        : 'emergency';

    let outcome = '';
    if (event === 'feedback') {
      if (typeof rec.outcome !== 'string' || !ALLOWED_FEEDBACK.has(rec.outcome)) continue;
      outcome = rec.outcome;
    } else if (event === 'officer_reply') {
      outcome = typeof rec.outcome === 'string' && ALLOWED_REPLIES.has(rec.outcome) ? rec.outcome : '';
    }

    const lang = typeof rec.lang === 'string' && ALLOWED_LANGS.has(rec.lang) ? rec.lang : 'en';
    const app_version =
      typeof rec.app_version === 'string' && SEMVER_RE.test(rec.app_version) ? rec.app_version : '0.1.0';
    const step_id = typeof rec.step_id === 'string' && STEP_ID_RE.test(rec.step_id) ? rec.step_id : '';

    clean.push({
      ts: sanitizeTimestamp(rec.ts, nowMs),
      event,
      module,
      scenario_id: sanitizeScenarioId(rec.scenario_id),
      step_id,
      outcome,
      lang,
      app_version
    });
  }

  return { ok: true, events: clean, rawCount: rawList.length };
}
