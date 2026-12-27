import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  isTelemetryEnabled,
  roundTimestampToDay,
  setTelemetryEnabled,
  sliceSafeBatch,
  TELEMETRY_OPTOUT_KEY,
  trackEvent,
  type TelemetryEvent
} from '../src/telemetry/beacon';
import worker from '../worker/index';
import type {
  D1Database,
  D1PreparedStatement,
  DetailedStatsPayload,
  EdgeCache,
  Env,
  PublicStatsPayload
} from '../worker/types';

interface RecordedQuery {
  sql: string;
  params: unknown[];
}

function createMockDb(batchResponses: Array<{ results: unknown[] }> = []): {
  db: D1Database;
  batchCalls: RecordedQuery[][];
  runCalls: RecordedQuery[];
} {
  const batchCalls: RecordedQuery[][] = [];
  const runCalls: RecordedQuery[] = [];
  let batchIdx = 0;

  const db: D1Database = {
    prepare(query: string): D1PreparedStatement {
      const state: RecordedQuery = { sql: query, params: [] };
      const stmt: D1PreparedStatement & { _meta?: RecordedQuery } = {
        _meta: state,
        bind(...values: unknown[]) {
          state.params = values;
          return stmt;
        },
        async run() {
          runCalls.push(state);
          return { success: true };
        },
        async all<T>() {
          return { results: [] as T[] };
        },
        async first<T>() {
          return null as T | null;
        }
      };
      return stmt;
    },
    async batch(statements) {
      batchCalls.push(
        statements.map((s) => (s as D1PreparedStatement & { _meta?: RecordedQuery })._meta ?? { sql: '', params: [] })
      );
      const res = batchResponses[batchIdx] ? batchResponses : statements.map(() => ({ results: [] }));
      batchIdx++;
      return res as never;
    }
  };

  return { db, batchCalls, runCalls };
}

function createMockEnv(overrides: Partial<Env> = {}): Env {
  return {
    ASSETS: {
      async fetch(input) {
        return new Response(`SPA:${String(input)}`, { status: 200 });
      }
    },
    ...overrides
  };
}

function installMockEdgeCache(): { store: Map<string, Response>; restore: () => void } {
  const store = new Map<string, Response>();
  const g = globalThis as unknown as { caches?: { default?: EdgeCache } };
  const prev = g.caches;
  g.caches = {
    default: {
      async match(req) {
        const key = typeof req === 'string' ? req : req.url;
        const found = store.get(key);
        return found ? found.clone() : undefined;
      },
      async put(req, res) {
        const key = typeof req === 'string' ? req : req.url;
        store.set(key, res.clone());
      }
    }
  };
  return {
    store,
    restore() {
      g.caches = prev;
    }
  };
}

describe('Hardened Case-Builder Telemetry Worker & Beacon', () => {
  let restoreCache: (() => void) | null = null;

  afterEach(() => {
    if (restoreCache) {
      restoreCache();
      restoreCache = null;
    }
  });

  it('enforces 200-line limit on every worker/*.ts file', () => {
    const dir = path.resolve('worker');
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.ts')) continue;
      const lines = fs.readFileSync(path.join(dir, name), 'utf8').split('\n').length;
      expect(lines, `worker/${name} has ${lines} lines`).toBeLessThanOrEqual(200);
    }
  });

  it('blocks foreign Origin and missing Origin on POST /api/event with 403', async () => {
    const env = createMockEnv();
    const evilReq = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { Origin: 'https://spam.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: [{ event: 'app_open', module: 'case', lang: 'en' }] })
    });
    expect((await worker.fetch(evilReq, env)).status).toBe(403);

    const noOriginReq = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: [{ event: 'app_open', module: 'case', lang: 'en' }] })
    });
    expect((await worker.fetch(noOriginReq, env)).status).toBe(403);

    const foliarioReq = new Request('https://solicarta.semyonsychov.workers.dev/api/event', {
      method: 'POST',
      headers: { Origin: 'https://foliario.org', 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: [{ event: 'app_open', module: 'case', lang: 'es' }] })
    });
    expect((await worker.fetch(foliarioReq, env)).status).toBe(200);
  });

  it('rejects payloads exceeding 8 KB with 413', async () => {
    const env = createMockEnv();
    const hugeBody = JSON.stringify({ events: [{ event: 'app_open', module: 'case', pad: 'x'.repeat(9000) }] });
    const req = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { Origin: 'https://solicarta.org', 'Content-Type': 'application/json' },
      body: hugeBody
    });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(413);
  });

  it('uses env.DB.batch(), whitelists case funnel events, scrubs scenario_id/PII, and drops invalid or legacy events', async () => {
    const { db, batchCalls, runCalls } = createMockDb();
    const env = createMockEnv({ DB: db });
    const nowIso = new Date().toISOString();

    const req = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { Origin: 'https://solicarta.org', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        events: [
          { ts: nowIso, event: 'app_open', module: 'case', scenario_id: 'John Doe PII', lang: 'ru', app_version: '0.1.0', passport: 'AB123' },
          { ts: nowIso, event: 'case_start', module: 'case', outcome: 'new', lang: 'es', app_version: '0.1.0' },
          { ts: nowIso, event: 'case_start', module: 'case', outcome: 'restore', lang: 'uk', app_version: '0.1.0' },
          { ts: nowIso, event: 'step_view', module: 'case', step_id: 'step_3', outcome: 'leak', lang: 'ar', app_version: '0.1.0' },
          { ts: nowIso, event: 'step_view', module: 'case', step_id: 'step_5', lang: 'es', app_version: '0.1.0' },
          { ts: nowIso, event: 'case_export', module: 'case', outcome: 'html', lang: 'fr', app_version: '0.1.0' },
          { ts: '2099-01-01T00:00:00.000Z', event: 'feedback', module: 'case', outcome: 'yes', lang: 'en', app_version: 'evil<script>' },
          // Dropped events: legacy names, wrong module, invalid step_id, invalid outcomes
          { event: 'scenario_start', module: 'case', lang: 'en' },
          { event: 'card_shown', module: 'case', lang: 'en' },
          { event: 'officer_reply', module: 'case', outcome: 'show_id', lang: 'en' },
          { event: 'app_open', module: 'other', lang: 'en' },
          { event: 'step_view', module: 'case', step_id: 'step_9', lang: 'en' },
          { event: 'step_view', module: 'case', lang: 'en' },
          { event: 'case_start', module: 'case', outcome: 'hacked', lang: 'en' },
          { event: 'case_export', module: 'case', outcome: 'docx', lang: 'en' },
          { event: 'feedback', module: 'case', outcome: 'maybe', lang: 'en' }
        ]
      })
    });

    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; accepted: number; dropped: number; stored: boolean };
    expect(body).toEqual({ ok: true, accepted: 7, dropped: 9, stored: true });

    expect(runCalls.length).toBe(0);
    expect(batchCalls.length).toBe(1);
    expect(batchCalls[0].length).toBe(7);

    expect(batchCalls[0][0].params.slice(1)).toEqual(['app_open', 'case', '', '', '', 'ru', '0.1.0']);
    expect(batchCalls[0][1].params.slice(1)).toEqual(['case_start', 'case', '', '', 'new', 'es', '0.1.0']);
    expect(batchCalls[0][2].params.slice(1)).toEqual(['case_start', 'case', '', '', 'restore', 'uk', '0.1.0']);
    expect(batchCalls[0][3].params.slice(1)).toEqual(['step_view', 'case', '', 'step_3', '', 'ar', '0.1.0']);
    expect(batchCalls[0][4].params.slice(1)).toEqual(['step_view', 'case', '', 'step_5', '', 'es', '0.1.0']);
    expect(batchCalls[0][5].params.slice(1)).toEqual(['case_export', 'case', '', '', 'html', 'fr', '0.1.0']);
    expect(batchCalls[0][6].params.slice(1)).toEqual(['feedback', 'case', '', '', 'yes', 'en', '0.1.0']);
    for (const q of batchCalls[0]) {
      expect(String(q.params[0])).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/);
    }
    expect(Date.parse(String(batchCalls[0][6].params[0]))).toBeLessThan(Date.now() + 10_000);
  });

  it('aggregates /api/stats for the case funnel via DB.batch() and serves 5-min Edge Cache HIT', async () => {
    const cacheMock = installMockEdgeCache();
    restoreCache = cacheMock.restore;

    const { db, batchCalls } = createMockDb([
      {
        results: [
          { event: 'app_open', count: 120 },
          { event: 'case_start', count: 50 },
          { event: 'step_view', count: 140 },
          { event: 'case_export', count: 25 },
          { event: 'feedback', count: 10 }
        ]
      },
      {
        results: [
          { outcome: 'yes', count: 7 },
          { outcome: 'partial', count: 2 },
          { outcome: 'no', count: 1 }
        ]
      },
      { results: [{ lang: 'ru', opens: 60, exports: 14, total: 150 }] },
      {
        results: [
          { step_id: 'step_1', views: 50 },
          { step_id: 'step_2', views: 40 },
          { step_id: 'step_3', views: 30 },
          { step_id: 'step_4', views: 20 },
          { step_id: 'step_5', views: 15 }
        ]
      },
      {
        results: [
          { format: 'pdf', count: 12 },
          { format: 'html', count: 8 },
          { format: 'backup', count: 5 }
        ]
      },
      { results: [{ day: '2026-12-26', opens: 18, exports: 4 }] }
    ]);
    const env = createMockEnv({ DB: db });

    const res1 = await worker.fetch(new Request('https://solicarta.org/api/stats?window=30d&noise=1'), env);
    expect(res1.status).toBe(200);
    expect(res1.headers.get('X-Stats-Cache')).toBe('MISS');
    expect(res1.headers.get('Cache-Control')).toContain('max-age=300');
    const json1 = (await res1.json()) as PublicStatsPayload;
    expect(json1.status).toBe('ok');
    expect(json1.funnel).toEqual({
      app_open: 120,
      case_start: 50,
      step_view: 140,
      case_export: 25,
      feedback: 10
    });
    expect(json1.feedback.helped_pct).toBe(90);
    expect(json1.feedback.strict_yes_pct).toBe(70);
    expect(json1.by_step).toHaveLength(5);
    expect(json1.by_export).toEqual([
      { format: 'pdf', count: 12 },
      { format: 'html', count: 8 },
      { format: 'backup', count: 5 }
    ]);
    expect(json1.by_lang).toEqual([{ lang: 'ru', opens: 60, exports: 14, total: 150 }]);
    expect(json1.daily).toEqual([{ day: '2026-12-26', opens: 18, exports: 4 }]);
    expect(batchCalls.length).toBe(1);

    const res2 = await worker.fetch(new Request('https://solicarta.org/api/stats?window=30d&bust=999'), env);
    expect(res2.status).toBe(200);
    expect(res2.headers.get('X-Stats-Cache')).toBe('HIT');
    expect(batchCalls.length).toBe(1);
  });

  it('protects /api/stats/detail with STATS_SECRET (503, 401, 200) and returns case detail payload', async () => {
    const { db } = createMockDb([
      { results: [{ total_rows: 84, first_ts: '2026-12-01T00:00:00Z', last_ts: '2026-12-26T12:00:00Z' }] },
      { results: [{ format: 'html', count: 14 }, { format: 'pdf', count: 10 }] },
      { results: [{ step_id: 'step_1', count: 30 }, { step_id: 'step_4', count: 18 }] },
      { results: [{ app_version: '0.1.0', count: 84 }] }
    ]);

    const unconfRes = await worker.fetch(
      new Request('https://solicarta.org/api/stats/detail'),
      createMockEnv({ DB: db })
    );
    expect(unconfRes.status).toBe(503);

    const secret = 'super-secret-ngo-token-2026-xyz';
    const env = createMockEnv({ DB: db, STATS_SECRET: secret });

    const wrongRes = await worker.fetch(
      new Request('https://solicarta.org/api/stats/detail', {
        headers: { Authorization: 'Bearer wrong-token' }
      }),
      env
    );
    expect(wrongRes.status).toBe(401);

    const okRes = await worker.fetch(
      new Request('https://solicarta.org/api/stats/detail?window=all', {
        headers: { Authorization: `Bearer ${secret}` }
      }),
      env
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('Cache-Control')).toContain('no-store');
    const detail = (await okRes.json()) as DetailedStatsPayload;
    expect(detail.status).toBe('ok');
    expect(detail.totals.total_rows).toBe(84);
    expect(detail.exports_by_format).toEqual([
      { format: 'html', count: 14 },
      { format: 'pdf', count: 10 }
    ]);
    expect(detail.steps).toEqual([
      { step_id: 'step_1', count: 30 },
      { step_id: 'step_4', count: 18 }
    ]);
    expect(detail.versions).toEqual([{ app_version: '0.1.0', count: 84 }]);
  });

  it('returns 404 JSON for unknown /api/* routes and serves SPA for /stats', async () => {
    const env = createMockEnv();
    const api404 = await worker.fetch(new Request('https://solicarta.org/api/unknown'), env);
    expect(api404.status).toBe(404);

    const spa = await worker.fetch(new Request('https://solicarta.org/stats'), env);
    expect(spa.status).toBe(200);
    expect(await spa.text()).toBe('SPA:https://solicarta.org/');
  });

  it('chunks client telemetry queue safely below the 8 KB Worker limit', () => {
    const bigQueue: TelemetryEvent[] = Array.from({ length: 50 }, () => ({
      ts: '2026-12-26T12:00:00.000Z',
      event: 'step_view',
      module: 'case',
      step_id: 'step_2',
      lang: 'ru',
      app_version: '0.1.0'
    }));

    const { batch, body } = sliceSafeBatch(bigQueue);
    expect(batch.length).toBeLessThanOrEqual(25);
    expect(new TextEncoder().encode(body).byteLength).toBeLessThan(8192);
  });

  it('whitelists ar, en, es, fr, ru, uk and normalizes unknown langs to en', async () => {
    const { db, batchCalls } = createMockDb();
    const env = createMockEnv({ DB: db });
    const req = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { Origin: 'https://solicarta.org', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        events: [
          { event: 'app_open', module: 'case', lang: 'uk' },
          { event: 'app_open', module: 'case', lang: 'ar' },
          { event: 'app_open', module: 'case', lang: 'fr' },
          { event: 'app_open', module: 'case', lang: 'de' }
        ]
      })
    });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    expect(batchCalls.length).toBe(1);
    const langs = batchCalls[0].map((q) => q.params[6]);
    expect(langs).toEqual(['uk', 'ar', 'fr', 'en']);
  });

  it('rounds client telemetry timestamps to UTC day and honors telemetry opt-out', () => {
    expect(roundTimestampToDay(new Date('2026-05-14T19:42:11.123Z'))).toBe('2026-05-14T00:00:00.000Z');

    const store = new Map<string, string>();
    const g = globalThis as unknown as { localStorage?: Storage };
    const prevLs = g.localStorage;
    g.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
      clear: () => { store.clear(); },
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() { return store.size; }
    };

    try {
      expect(isTelemetryEnabled()).toBe(true);
      trackEvent({ event: 'app_open', module: 'case', lang: 'es' });
      const rawQueued = store.get('solicarta_telemetry_queue_v1');
      expect(rawQueued).toBeTruthy();
      const parsed = JSON.parse(rawQueued!) as TelemetryEvent[];
      expect(parsed[0].ts).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/);

      setTelemetryEnabled(false);
      expect(isTelemetryEnabled()).toBe(false);
      expect(store.get(TELEMETRY_OPTOUT_KEY)).toBe('1');
      expect(store.get('solicarta_telemetry_queue_v1')).toBeUndefined();

      trackEvent({ event: 'case_start', module: 'case', outcome: 'new', lang: 'ru' });
      expect(store.get('solicarta_telemetry_queue_v1')).toBeUndefined();

      setTelemetryEnabled(true);
      expect(isTelemetryEnabled()).toBe(true);
    } finally {
      g.localStorage = prevLs;
    }
  });
});
