-- Cloudflare D1 schema for anonymous, zero-PII SoliCarta impact metrics
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  event TEXT NOT NULL,
  module TEXT NOT NULL,
  scenario_id TEXT DEFAULT '',
  lang TEXT NOT NULL,
  outcome TEXT DEFAULT '',
  app_version TEXT DEFAULT '0.1.0'
);

CREATE INDEX IF NOT EXISTS idx_events_event_ts ON events(event, ts);
CREATE INDEX IF NOT EXISTS idx_events_scenario ON events(scenario_id);
