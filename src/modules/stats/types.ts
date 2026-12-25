export type StatsWindow = '7d' | '30d' | 'all';

export interface PublicStats {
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

export interface DetailedStats {
  status: 'ok' | 'no_db_bound';
  window: StatsWindow;
  generated_at: string;
  totals: { total_rows: number; first_ts: string | null; last_ts: string | null };
  subcards: Array<{ scenario_id: string; event: string; count: number }>;
  officer_replies: Array<{ outcome: string; count: number }>;
  versions: Array<{ app_version: string; count: number }>;
}

const SCENARIO_TITLE_KEYS: Record<string, string> = {
  medical_triage: 'scenario.medical_triage.title',
  medical_injury: 'scenario.medical_injury.title',
  police_threats: 'scenario.police_threats.title',
  police_hate: 'scenario.police_hate.title',
  shelter_conflict: 'scenario.shelter_conflict.title',
  docs_access: 'scenario.docs_access.title',
  bridge: 'home.bridgeTitle'
};

export function getScenarioTitleKey(id: string): string | null {
  return SCENARIO_TITLE_KEYS[id] ?? null;
}

export function safePct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.min(100, Math.round((part / whole) * 100));
}

export function formatSnapshotTime(iso: string, lang: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(lang, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}
