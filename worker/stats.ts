import type { D1Result, EdgeCache, Env, ExecutionContext, PublicStatsPayload, StatsWindow } from './types';

export const STATS_CACHE_TTL_SEC = 300;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff'
};

function getEdgeCache(): EdgeCache | null {
  const g = globalThis as unknown as { caches?: { default?: EdgeCache } };
  return g.caches?.default ?? null;
}

export function parseWindow(raw: string | null): StatsWindow {
  if (raw === '7d' || raw === '30d' || raw === 'all') return raw;
  return '30d';
}

export function windowSinceIso(win: StatsWindow, nowMs: number): string {
  if (win === '7d') return new Date(nowMs - 7 * DAY_MS).toISOString();
  if (win === '30d') return new Date(nowMs - 30 * DAY_MS).toISOString();
  return '1970-01-01T00:00:00.000Z';
}

function emptyPublicPayload(status: 'ok' | 'no_db_bound', win: StatsWindow, nowIso: string): PublicStatsPayload {
  return {
    status,
    window: win,
    cache_ttl_sec: STATS_CACHE_TTL_SEC,
    generated_at: nowIso,
    funnel: { app_open: 0, case_start: 0, step_view: 0, case_export: 0, feedback: 0 },
    feedback: { yes: 0, partial: 0, no: 0, total: 0, helped_pct: null, strict_yes_pct: null },
    by_lang: [],
    by_step: [],
    by_export: [],
    daily: []
  };
}

export async function handlePublicStats(
  request: Request,
  env: Env,
  ctx?: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);
  const win = parseWindow(url.searchParams.get('window'));
  const cache = getEdgeCache();
  const cacheKey = new Request(`https://solicarta-stats.internal/api/stats?window=${win}`, { method: 'GET' });

  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const headers = new Headers(hit.headers);
      headers.set('X-Stats-Cache', 'HIT');
      return new Response(hit.body, { status: hit.status, headers });
    }
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  if (!env.DB) {
    return new Response(JSON.stringify(emptyPublicPayload('no_db_bound', win, nowIso)), {
      headers: NO_STORE_HEADERS
    });
  }

  const sinceIso = windowSinceIso(win, nowMs);
  const dailySinceIso = win === '7d' ? sinceIso : new Date(nowMs - 30 * DAY_MS).toISOString();

  let batchResults: D1Result[];
  try {
    batchResults = await env.DB.batch([
      env.DB.prepare(
        "SELECT event, COUNT(*) AS count FROM telemetry_events WHERE module = 'case' AND ts >= ? GROUP BY event"
      ).bind(sinceIso),
      env.DB.prepare(
        "SELECT outcome, COUNT(*) AS count FROM telemetry_events WHERE module = 'case' AND event = 'feedback' AND ts >= ? GROUP BY outcome"
      ).bind(sinceIso),
      env.DB.prepare(
        `SELECT lang,
          SUM(CASE WHEN event = 'app_open' THEN 1 ELSE 0 END) AS opens,
          SUM(CASE WHEN event = 'case_export' THEN 1 ELSE 0 END) AS exports,
          COUNT(*) AS total
        FROM telemetry_events WHERE module = 'case' AND ts >= ? GROUP BY lang ORDER BY total DESC LIMIT 12`
      ).bind(sinceIso),
      env.DB.prepare(
        `SELECT step_id, COUNT(*) AS views
        FROM telemetry_events
        WHERE module = 'case' AND event = 'step_view' AND step_id IN ('step_1','step_2','step_3','step_4','step_5') AND ts >= ?
        GROUP BY step_id ORDER BY step_id ASC`
      ).bind(sinceIso),
      env.DB.prepare(
        `SELECT outcome AS format, COUNT(*) AS count
        FROM telemetry_events
        WHERE module = 'case' AND event = 'case_export' AND outcome IN ('pdf','html','backup') AND ts >= ?
        GROUP BY outcome ORDER BY count DESC`
      ).bind(sinceIso),
      env.DB.prepare(
        `SELECT substr(ts, 1, 10) AS day,
          SUM(CASE WHEN event = 'app_open' THEN 1 ELSE 0 END) AS opens,
          SUM(CASE WHEN event = 'case_export' THEN 1 ELSE 0 END) AS exports
        FROM telemetry_events WHERE module = 'case' AND ts >= ? GROUP BY day ORDER BY day ASC LIMIT 31`
      ).bind(dailySinceIso)
    ]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('no such table')) {
      return new Response(JSON.stringify(emptyPublicPayload('no_db_bound', win, nowIso)), {
        headers: NO_STORE_HEADERS
      });
    }
    return new Response(JSON.stringify({ ok: false, error: 'db_unavailable' }), {
      status: 503,
      headers: NO_STORE_HEADERS
    });
  }

  const [funnelRes, feedbackRes, langRes, stepRes, exportRes, dailyRes] = batchResults;
  const payload = emptyPublicPayload('ok', win, nowIso);
  for (const row of funnelRes.results as Array<{ event: string; count: number }>) {
    if (row.event in payload.funnel) {
      payload.funnel[row.event as keyof PublicStatsPayload['funnel']] = Number(row.count) || 0;
    }
  }
  for (const row of feedbackRes.results as Array<{ outcome: string; count: number }>) {
    const n = Number(row.count) || 0;
    if (row.outcome === 'yes') payload.feedback.yes = n;
    else if (row.outcome === 'partial') payload.feedback.partial = n;
    else if (row.outcome === 'no') payload.feedback.no = n;
  }
  const fbTotal = payload.feedback.yes + payload.feedback.partial + payload.feedback.no;
  payload.feedback.total = fbTotal;
  if (fbTotal > 0) {
    payload.feedback.helped_pct = Math.round(((payload.feedback.yes + payload.feedback.partial) / fbTotal) * 100);
    payload.feedback.strict_yes_pct = Math.round((payload.feedback.yes / fbTotal) * 100);
  }

  payload.by_lang = (langRes.results as Array<Record<string, unknown>>).map((r) => ({
    lang: String(r.lang ?? 'en'),
    opens: Number(r.opens) || 0,
    exports: Number(r.exports) || 0,
    total: Number(r.total) || 0
  }));

  payload.by_step = (stepRes.results as Array<Record<string, unknown>>).map((r) => ({
    step_id: String(r.step_id ?? ''),
    views: Number(r.views) || 0
  }));

  payload.by_export = (exportRes.results as Array<Record<string, unknown>>).map((r) => ({
    format: String(r.format ?? ''),
    count: Number(r.count) || 0
  }));

  payload.daily = (dailyRes.results as Array<Record<string, unknown>>).map((r) => ({
    day: String(r.day ?? ''),
    opens: Number(r.opens) || 0,
    exports: Number(r.exports) || 0
  }));

  const response = new Response(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${STATS_CACHE_TTL_SEC}, s-maxage=${STATS_CACHE_TTL_SEC}`,
      'X-Stats-Cache': 'MISS',
      'X-Content-Type-Options': 'nosniff'
    }
  });

  if (cache) {
    const putPromise = cache.put(cacheKey, response.clone()).catch(() => {});
    if (ctx) ctx.waitUntil(putPromise);
    else await putPromise;
  }
  return response;
}
