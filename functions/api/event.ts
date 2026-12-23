interface D1Database {
  prepare(query: string): {
    bind(...values: unknown[]): { run(): Promise<unknown> };
  };
}
interface Env {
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

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const body = (await context.request.json()) as { events?: Array<Record<string, unknown>> };
    const events = Array.isArray(body?.events) ? body.events.slice(0, 50) : [];
    if (context.env.DB && events.length > 0) {
      for (const e of events) {
        const name = typeof e.event === 'string' && ALLOWED.has(e.event) ? e.event : null;
        if (!name) continue;
        await context.env.DB.prepare(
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
    return new Response(JSON.stringify({ ok: true, accepted: events.length }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch {
    return new Response(JSON.stringify({ ok: false }), { status: 400 });
  }
};
