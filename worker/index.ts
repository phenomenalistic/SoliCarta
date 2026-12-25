import { isAllowedOrigin, MAX_BODY_BYTES, readBoundedJson } from './security';
import { handlePublicStats } from './stats';
import { handleDetailedStats } from './statsDetail';
import type { Env, ExecutionContext } from './types';
import { sanitizeEvents } from './validate';

const INSERT_SQL =
  'INSERT INTO telemetry_events (ts, event, module, scenario_id, step_id, outcome, lang, app_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

async function handleEventIngest(request: Request, env: Env): Promise<Response> {
  if (!isAllowedOrigin(request, env)) {
    return json({ ok: false, error: 'forbidden_origin' }, 403);
  }

  const parsed = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return json({ ok: false, error: parsed.error }, parsed.status);
  }

  const sanitized = sanitizeEvents(parsed.data);
  if (!sanitized.ok) {
    return json({ ok: false, error: 'invalid_payload' }, 400);
  }

  let stored = false;
  if (env.DB && sanitized.events.length > 0) {
    try {
      const statements = sanitized.events.map((e) =>
        env.DB!.prepare(INSERT_SQL).bind(
          e.ts,
          e.event,
          e.module,
          e.scenario_id,
          e.step_id,
          e.outcome,
          e.lang,
          e.app_version
        )
      );
      await env.DB.batch(statements);
      stored = true;
    } catch {
      return json({ ok: false, error: 'db_unavailable' }, 503);
    }
  }

  return json({
    ok: true,
    accepted: sanitized.events.length,
    dropped: sanitized.rawCount - sanitized.events.length,
    stored
  });
}

export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/event') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
      return handleEventIngest(request, env);
    }

    if (url.pathname === '/api/stats') {
      if (request.method !== 'GET') return json({ ok: false, error: 'method_not_allowed' }, 405);
      return handlePublicStats(request, env, ctx);
    }

    if (url.pathname === '/api/stats/detail') {
      if (request.method !== 'GET') return json({ ok: false, error: 'method_not_allowed' }, 405);
      return handleDetailedStats(request, env);
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ ok: false, error: 'not_found' }, 404);
    }

    return env.ASSETS.fetch(new URL('/', request.url));
  }
};
