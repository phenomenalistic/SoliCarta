interface D1Database {
  prepare(query: string): { all(): Promise<{ results: unknown[] }> };
}
interface Env {
  DB?: D1Database;
}

export const onRequestGet = async (context: { env: Env }) => {
  if (!context.env.DB) {
    return new Response(JSON.stringify({ status: 'no_db_bound', totals: [] }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  const byEvent = await context.env.DB.prepare(
    'SELECT event, scenario_id, outcome, lang, COUNT(*) as count FROM telemetry_events GROUP BY event, scenario_id, outcome, lang ORDER BY count DESC LIMIT 100'
  ).all();
  return new Response(JSON.stringify({ status: 'ok', totals: byEvent.results }), {
    headers: { 'Content-Type': 'application/json' }
  });
};
