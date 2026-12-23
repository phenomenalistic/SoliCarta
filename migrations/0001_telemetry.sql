CREATE TABLE IF NOT EXISTS telemetry_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  event TEXT NOT NULL,
  module TEXT NOT NULL,
  scenario_id TEXT,
  step_id TEXT,
  outcome TEXT,
  lang TEXT NOT NULL,
  app_version TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_telemetry_event_ts ON telemetry_events (event, ts);
CREATE INDEX IF NOT EXISTS idx_telemetry_scenario ON telemetry_events (scenario_id, outcome);
