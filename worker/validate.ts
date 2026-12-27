import type { SanitizedEvent } from './types';

export const MAX_BATCH_EVENTS = 30;
const MAX_PAST_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FUTURE_MS = 5 * 60 * 1000;

const ALLOWED_EVENTS = new Set<SanitizedEvent['event']>([
  'app_open',
  'case_start',
  'step_view',
  'case_export',
  'feedback'
]);
const ALLOWED_MODULES = new Set<SanitizedEvent['module']>(['case']);
const ALLOWED_LANGS = new Set(['ar', 'en', 'es', 'fr', 'ru', 'uk']);
const ALLOWED_STEPS = new Set(['step_1', 'step_2', 'step_3', 'step_4', 'step_5']);
const ALLOWED_CASE_START = new Set(['new', 'restore']);
const ALLOWED_CASE_EXPORT = new Set(['pdf', 'html', 'backup']);
const ALLOWED_FEEDBACK = new Set(['yes', 'partial', 'no']);
const SEMVER_RE = /^\d{1,2}\.\d{1,2}\.\d{1,2}$/;

function toUtcDayIso(ms: number): string {
  return `${new Date(ms).toISOString().slice(0, 10)}T00:00:00.000Z`;
}

function sanitizeTimestamp(raw: unknown, nowMs: number): string {
  if (typeof raw === 'string' && raw.length <= 36) {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed) && parsed >= nowMs - MAX_PAST_MS && parsed <= nowMs + MAX_FUTURE_MS) {
      return toUtcDayIso(parsed);
    }
  }
  return toUtcDayIso(nowMs);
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

    if (typeof rec.module !== 'string' || !ALLOWED_MODULES.has(rec.module as SanitizedEvent['module'])) {
      continue;
    }

    let step_id = '';
    let outcome = '';

    if (event === 'case_start') {
      if (typeof rec.outcome !== 'string' || !ALLOWED_CASE_START.has(rec.outcome)) continue;
      outcome = rec.outcome;
    } else if (event === 'step_view') {
      if (typeof rec.step_id !== 'string' || !ALLOWED_STEPS.has(rec.step_id)) continue;
      step_id = rec.step_id;
    } else if (event === 'case_export') {
      if (typeof rec.outcome !== 'string' || !ALLOWED_CASE_EXPORT.has(rec.outcome)) continue;
      outcome = rec.outcome;
    } else if (event === 'feedback') {
      if (typeof rec.outcome !== 'string' || !ALLOWED_FEEDBACK.has(rec.outcome)) continue;
      outcome = rec.outcome;
    }

    const lang = typeof rec.lang === 'string' && ALLOWED_LANGS.has(rec.lang) ? rec.lang : 'en';
    const app_version =
      typeof rec.app_version === 'string' && SEMVER_RE.test(rec.app_version) ? rec.app_version : '0.1.0';

    clean.push({
      ts: sanitizeTimestamp(rec.ts, nowMs),
      event,
      module: 'case',
      scenario_id: '',
      step_id,
      outcome,
      lang,
      app_version
    });
  }

  return { ok: true, events: clean, rawCount: rawList.length };
}
