interface D1Database {
  prepare(query: string): {
    bind(...values: unknown[]): { run(): Promise<unknown> };
    all(): Promise<{ results: unknown[] }>;
  };
}

interface Fetcher {
  fetch(input: Request | URL | string): Promise<Response>;
}

interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
}

const ALLOWED = new Set([
  'app_open',
  'scenario_start',
  'card_shown',
  'officer_reply',
  'feedback',
  'case_export'
]);

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/event' && request.method === 'POST') {
      try {
        const body = (await request.json()) as { events?: Array<Record<string, unknown>> };
        const events = Array.isArray(body?.events) ? body.events.slice(0, 50) : [];
        if (env.DB && events.length > 0) {
          for (const e of events) {
            const name = typeof e.event === 'string' && ALLOWED.has(e.event) ? e.event : null;
            if (!name) continue;
            await env.DB.prepare(
              'INSERT INTO telemetry_events (ts, event, module, scenario_id, step_id, outcome, lang, app_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            )
              .bind(
                String(e.ts ?? new Date().toISOString()).slice(0, 32),
                name,
                String(e.module ?? 'emergency').slice(0, 20),
                String(e.scenario_id ?? '').slice(0, 64),
                String(e.step_id ?? '').slice(0, 64),
                String(e.outcome ?? '').slice(0, 32),
                String(e.lang ?? 'es').slice(0, 8),
                String(e.app_version ?? '0.1.0').slice(0, 16)
              )
              .run();
          }
        }
        return new Response(JSON.stringify({ ok: true, accepted: events.length }), { headers: JSON_HEADERS });
      } catch {
        return new Response(JSON.stringify({ ok: false }), { status: 400, headers: JSON_HEADERS });
      }
    }

    if (url.pathname === '/api/stats' && request.method === 'GET') {
      if (!env.DB) {
        return new Response(JSON.stringify({ status: 'no_db_bound', totals: [] }), { headers: JSON_HEADERS });
      }
      const res = await env.DB.prepare(
        'SELECT event, scenario_id, outcome, lang, COUNT(*) as count FROM telemetry_events GROUP BY event, scenario_id, outcome, lang ORDER BY count DESC LIMIT 100'
      ).all();
      return new Response(JSON.stringify({ status: 'ok', totals: res.results }), { headers: JSON_HEADERS });
    }

    return env.ASSETS.fetch(new URL('/index.html', request.url));
  }
};
