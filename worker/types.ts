export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success?: boolean;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<unknown>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = D1Result>(statements: D1PreparedStatement[]): Promise<T[]>;
}

export interface Fetcher {
  fetch(input: Request | URL | string): Promise<Response>;
}

export interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export interface EdgeCache {
  match(request: Request | string): Promise<Response | undefined>;
  put(request: Request | string, response: Response): Promise<void>;
}

export interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  STATS_SECRET?: string;
  ALLOWED_ORIGINS?: string;
}

export type StatsWindow = '7d' | '30d' | 'all';

export interface SanitizedEvent {
  ts: string;
  event: 'app_open' | 'scenario_start' | 'card_shown' | 'officer_reply' | 'feedback' | 'case_export';
  module: 'emergency' | 'case';
  scenario_id: string;
  step_id: string;
  outcome: string;
  lang: string;
  app_version: string;
}

export interface PublicStatsPayload {
  status: 'ok' | 'no_db_bound';
  window: StatsWindow;
  cache_ttl_sec: number;
  generated_at: string;
  funnel: {
    app_open: number;
    scenario_start: number;
    card_shown: number;
    officer_reply: number;
    feedback: number;
    case_export: number;
  };
  feedback: {
    yes: number;
    partial: number;
    no: number;
    total: number;
    helped_pct: number | null;
    strict_yes_pct: number | null;
  };
  by_lang: Array<{ lang: string; opens: number; cards: number; total: number }>;
  by_scenario: Array<{
    scenario: string;
    starts: number;
    cards: number;
    helped: number;
    feedback_total: number;
  }>;
  daily: Array<{ day: string; opens: number; cards: number }>;
}

export interface DetailedStatsPayload {
  status: 'ok' | 'no_db_bound';
  window: StatsWindow;
  generated_at: string;
  totals: { total_rows: number; first_ts: string | null; last_ts: string | null };
  subcards: Array<{ scenario_id: string; event: string; count: number }>;
  officer_replies: Array<{ outcome: string; count: number }>;
  versions: Array<{ app_version: string; count: number }>;
}
