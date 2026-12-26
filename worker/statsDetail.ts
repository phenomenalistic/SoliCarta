import { verifyStatsSecret } from './security';
import { NO_STORE_HEADERS, parseWindow, windowSinceIso } from './stats';
import type { D1Result, DetailedStatsPayload, Env } from './types';

export async function handleDetailedStats(request: Request, env: Env): Promise<Response> {
  const auth = verifyStatsSecret(request, env);
  if (auth === 'unconfigured') {
    return new Response(JSON.stringify({ ok: false, error: 'secret_not_configured' }), {
      status: 503,
      headers: NO_STORE_HEADERS
    });
  }
  if (auth === 'unauthorized') {
    return new Response(JSON.stringify({ ok: false, error: 'unauthorized' }), {
      status: 401,
      headers: { ...NO_STORE_HEADERS, 'WWW-Authenticate': 'Bearer' }
    });
  }

  const url = new URL(request.url);
  const win = parseWindow(url.searchParams.get('window'));
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (!env.DB) {
    const empty: DetailedStatsPayload = {
      status: 'no_db_bound',
      window: win,
      generated_at: nowIso,
      totals: { total_rows: 0, first_ts: null, last_ts: null },
      exports_by_format: [],
      steps: [],
      versions: []
    };
    return new Response(JSON.stringify(empty), { headers: NO_STORE_HEADERS });
  }

  const sinceIso = windowSinceIso(win, nowMs);
  let batchResults: D1Result[];
  try {
    batchResults = await env.DB.batch([
      env.DB.prepare(
        "SELECT COUNT(*) AS total_rows, MIN(ts) AS first_ts, MAX(ts) AS last_ts FROM telemetry_events WHERE module = 'case' AND ts >= ?"
      ).bind(sinceIso),
      env.DB.prepare(
        `SELECT outcome AS format, COUNT(*) AS count
        FROM telemetry_events WHERE module = 'case' AND event = 'case_export' AND outcome != '' AND ts >= ?
        GROUP BY outcome ORDER BY count DESC LIMIT 10`
      ).bind(sinceIso),
      env.DB.prepare(
        `SELECT step_id, COUNT(*) AS count
        FROM telemetry_events WHERE module = 'case' AND event = 'step_view' AND step_id != '' AND ts >= ?
        GROUP BY step_id ORDER BY step_id ASC LIMIT 10`
      ).bind(sinceIso),
      env.DB.prepare(
        `SELECT app_version, COUNT(*) AS count
        FROM telemetry_events WHERE module = 'case' AND ts >= ? GROUP BY app_version ORDER BY count DESC LIMIT 10`
      ).bind(sinceIso)
    ]);
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'db_unavailable' }), {
      status: 503,
      headers: NO_STORE_HEADERS
    });
  }

  const [totalsRes, exportsRes, stepsRes, versionsRes] = batchResults;
  const tRow = (totalsRes.results[0] ?? {}) as Record<string, unknown>;
  const payload: DetailedStatsPayload = {
    status: 'ok',
    window: win,
    generated_at: nowIso,
    totals: {
      total_rows: Number(tRow.total_rows) || 0,
      first_ts: tRow.first_ts ? String(tRow.first_ts) : null,
      last_ts: tRow.last_ts ? String(tRow.last_ts) : null
    },
    exports_by_format: (exportsRes.results as Array<Record<string, unknown>>).map((r) => ({
      format: String(r.format ?? ''),
      count: Number(r.count) || 0
    })),
    steps: (stepsRes.results as Array<Record<string, unknown>>).map((r) => ({
      step_id: String(r.step_id ?? ''),
      count: Number(r.count) || 0
    })),
    versions: (versionsRes.results as Array<Record<string, unknown>>).map((r) => ({
      app_version: String(r.app_version ?? ''),
      count: Number(r.count) || 0
    }))
  };

  return new Response(JSON.stringify(payload), { headers: NO_STORE_HEADERS });
}
