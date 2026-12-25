import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BRIDGE_CONFIG, SCENARIOS } from '../src/engine/content';
import { sliceSafeBatch, type TelemetryEvent } from '../src/telemetry/beacon';
import worker from '../worker/index';
import type { D1Database, D1PreparedStatement, EdgeCache, Env } from '../worker/types';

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

describe('Sprint 4 Hardened Telemetry Worker & Beacon', () => {
  let restoreCache: (() => void) | null = null;

  afterEach(() => {
    if (restoreCache) {
      restoreCache();
      restoreCache = null;
    }
  });

  it('enforces 200-line limit on every worker/*.ts file as well', () => {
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
      body: JSON.stringify({ events: [{ event: 'app_open', module: 'emergency', lang: 'en' }] })
    });
    expect((await worker.fetch(evilReq, env)).status).toBe(403);

    const noOriginReq = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: [{ event: 'app_open', module: 'emergency', lang: 'en' }] })
    });
    expect((await worker.fetch(noOriginReq, env)).status).toBe(403);
  });

  it('rejects payloads exceeding 8 KB with 413', async () => {
    const env = createMockEnv();
    const hugeBody = JSON.stringify({ events: [{ event: 'app_open', pad: 'x'.repeat(9000) }] });
    const req = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { Origin: 'https://solicarta.org', 'Content-Type': 'application/json' },
      body: hugeBody
    });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(413);
  });

  it('uses env.DB.batch() and strictly enforces field whitelist & Zero-PII', async () => {
    const { db, batchCalls, runCalls } = createMockDb();
    const env = createMockEnv({ DB: db });
    const nowIso = new Date().toISOString();

    const req = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { Origin: 'https://solicarta.org', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        events: [
          {
            ts: nowIso,
            event: 'card_shown',
            module: 'emergency',
            scenario_id: 'medical_triage:card_poisoning',
            lang: 'ru',
            app_version: '0.1.0',
            pii_name: 'Secret Name',
            passport: 'AB123456'
          },
          {
            ts: '2099-01-01T00:00:00.000Z',
            event: 'feedback',
            module: 'emergency',
            scenario_id: 'John Doe PII',
            outcome: 'yes',
            lang: 'es',
            app_version: 'evil<script>'
          },
          { event: 'feedback', module: 'emergency', outcome: 'hacked_text', lang: 'en' },
          { event: 'unknown_event', module: 'emergency', lang: 'en' }
        ]
      })
    });

    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; accepted: number; dropped: number; stored: boolean };
    expect(body).toEqual({ ok: true, accepted: 2, dropped: 2, stored: true });

    // Must use a single env.DB.batch() call, zero per-row .run() calls
    expect(runCalls.length).toBe(0);
    expect(batchCalls.length).toBe(1);
    expect(batchCalls[0].length).toBe(2);

    // Event 1 preserves valid whitelisted values
    expect(batchCalls[0][0].params.slice(1)).toEqual([
      'card_shown',
      'emergency',
      'medical_triage:card_poisoning',
      '',
      '',
      'ru',
      '0.1.0'
    ]);
    // Event 2 scrubs PII scenario_id, invalid version, and future timestamp
    expect(batchCalls[0][1].params.slice(1)).toEqual([
      'feedback',
      'emergency',
      '',
      '',
      'yes',
      'es',
      '0.1.0'
    ]);
    expect(Date.parse(String(batchCalls[0][1].params[0]))).toBeLessThan(Date.now() + 10_000);
  });

  it('aggregates /api/stats via DB.batch() and serves Cloudflare Cache API HIT for 5 min', async () => {
    const cacheMock = installMockEdgeCache();
    restoreCache = cacheMock.restore;

    const { db, batchCalls } = createMockDb([
      {
        results: [
          { event: 'app_open', count: 100 },
          { event: 'scenario_start', count: 60 },
          { event: 'card_shown', count: 45 },
          { event: 'feedback', count: 20 },
          { event: 'case_export', count: 8 }
        ]
      },
      {
        results: [
          { outcome: 'yes', count: 14 },
          { outcome: 'partial', count: 4 },
          { outcome: 'no', count: 2 }
        ]
      },
      { results: [{ lang: 'ru', opens: 70, cards: 30, total: 140 }] },
      { results: [{ scenario: 'medical_triage', starts: 30, cards: 25, helped: 10, feedback_total: 12 }] },
      { results: [{ day: '2026-12-25', opens: 12, cards: 6 }] }
    ]);
    const env = createMockEnv({ DB: db });

    const res1 = await worker.fetch(new Request('https://solicarta.org/api/stats?window=30d&noise=1'), env);
    expect(res1.status).toBe(200);
    expect(res1.headers.get('X-Stats-Cache')).toBe('MISS');
    expect(res1.headers.get('Cache-Control')).toContain('max-age=300');
    const json1 = (await res1.json()) as {
      status: string;
      funnel: { app_open: number; card_shown: number };
      feedback: { helped_pct: number; strict_yes_pct: number };
    };
    expect(json1.status).toBe('ok');
    expect(json1.funnel.app_open).toBe(100);
    expect(json1.feedback.helped_pct).toBe(90);
    expect(json1.feedback.strict_yes_pct).toBe(70);
    expect(batchCalls.length).toBe(1);

    // Repeat with different random query param -> still hits canonical cache key, 0 extra DB calls!
    const res2 = await worker.fetch(new Request('https://solicarta.org/api/stats?window=30d&bust=999'), env);
    expect(res2.status).toBe(200);
    expect(res2.headers.get('X-Stats-Cache')).toBe('HIT');
    expect(batchCalls.length).toBe(1);
  });

  it('protects /api/stats/detail with STATS_SECRET (503 unconfigured, 401 wrong, 200 valid)', async () => {
    const { db } = createMockDb([
      { results: [{ total_rows: 42, first_ts: '2026-12-01T00:00:00Z', last_ts: '2026-12-25T12:00:00Z' }] },
      { results: [{ scenario_id: 'police_hate:card_hate', event: 'card_shown', count: 7 }] },
      { results: [{ outcome: 'call_interpreter', count: 5 }] },
      { results: [{ app_version: '0.1.0', count: 42 }] }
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
    const detail = (await okRes.json()) as { status: string; totals: { total_rows: number } };
    expect(detail.status).toBe('ok');
    expect(detail.totals.total_rows).toBe(42);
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
      ts: '2026-12-25T12:00:00.000Z',
      event: 'card_shown',
      module: 'emergency',
      scenario_id: 'medical_triage:card_poisoning',
      lang: 'ru',
      app_version: '0.1.0'
    }));

    const { batch, body } = sliceSafeBatch(bigQueue);
    expect(batch.length).toBeLessThanOrEqual(25);
    expect(new TextEncoder().encode(body).byteLength).toBeLessThan(8192);
  });

  it('whitelists uk, ar, fr alongside en, es, ru and normalizes unknown langs to en', async () => {
    const { db, batchCalls } = createMockDb();
    const env = createMockEnv({ DB: db });
    const req = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { Origin: 'https://solicarta.org', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        events: [
          { event: 'app_open', module: 'emergency', lang: 'uk' },
          { event: 'app_open', module: 'emergency', lang: 'ar' },
          { event: 'app_open', module: 'emergency', lang: 'fr' },
          { event: 'app_open', module: 'emergency', lang: 'de' }
        ]
      })
    });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    expect(batchCalls.length).toBe(1);
    const langs = batchCalls[0].map((q) => q.params[6]);
    expect(langs).toEqual(['uk', 'ar', 'fr', 'en']);
  });
  it('whitelists every single card branch across all 6 scenarios and bridge combos without dropping', async () => {
    const { db, batchCalls } = createMockDb();
    const env = createMockEnv({ DB: db });

    const allTags: string[] = [];
    for (const sc of SCENARIOS) {
      for (const cardId of Object.keys(sc.cards)) {
        allTags.push(`${sc.id}:${cardId}`);
      }
    }
    for (const rec of BRIDGE_CONFIG.recipients) {
      for (const urg of BRIDGE_CONFIG.urgencies) {
        allTags.push(`bridge:${rec.id}:${urg.id}`);
      }
    }
    expect(allTags.length).toBe(29 + 12);

    // Send in chunks of 25 (below MAX_BATCH_EVENTS = 30)
    const savedTags: string[] = [];
    for (let i = 0; i < allTags.length; i += 25) {
      const chunk = allTags.slice(i, i + 25);
      const req = new Request('https://solicarta.org/api/event', {
        method: 'POST',
        headers: { Origin: 'https://solicarta.org', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          events: chunk.map((tag) => ({
            event: 'card_shown',
            module: 'emergency',
            scenario_id: tag,
            lang: 'es',
            app_version: '0.1.0'
          }))
        })
      });
      const res = await worker.fetch(req, env);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { accepted: number; dropped: number };
      expect(body.accepted).toBe(chunk.length);
      expect(body.dropped).toBe(0);
    }

    for (const call of batchCalls) {
      for (const q of call) savedTags.push(String(q.params[3]));
    }
    expect(savedTags).toEqual(allTags);

    // Reject unknown/invented sub-card tags (scrubbed to empty string)
    const fakeReq = new Request('https://solicarta.org/api/event', {
      method: 'POST',
      headers: { Origin: 'https://solicarta.org', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        events: [
          { event: 'card_shown', module: 'emergency', scenario_id: 'medical_triage:card_invented', lang: 'es' },
          { event: 'card_shown', module: 'emergency', scenario_id: 'bridge:unknown:high', lang: 'es' }
        ]
      })
    });
    const fakeRes = await worker.fetch(fakeReq, env);
    expect(fakeRes.status).toBe(200);
    const lastBatch = batchCalls[batchCalls.length - 1];
    expect(lastBatch.map((q) => q.params[3])).toEqual(['', '']);
  });
});
