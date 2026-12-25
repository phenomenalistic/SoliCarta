CREATE INDEX IF NOT EXISTS idx_telemetry_ts ON telemetry_events (ts);
CREATE INDEX IF NOT EXISTS idx_telemetry_lang_ts ON telemetry_events (lang, ts);
