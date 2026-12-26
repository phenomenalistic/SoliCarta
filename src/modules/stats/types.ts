export type StatsWindow = '7d' | '30d' | 'all';

export interface PublicStats {
  status: 'ok' | 'no_db_bound';
  window: StatsWindow;
  cache_ttl_sec: number;
  generated_at: string;
  funnel: {
    app_open: number;
    case_start: number;
    step_view: number;
    case_export: number;
    feedback: number;
  };
  feedback: {
    yes: number;
    partial: number;
    no: number;
    total: number;
    helped_pct: number | null;
    strict_yes_pct: number | null;
  };
  by_lang: Array<{ lang: string; opens: number; exports: number; total: number }>;
  by_step: Array<{ step_id: string; views: number }>;
  by_export: Array<{ format: string; count: number }>;
  daily: Array<{ day: string; opens: number; exports: number }>;
}

export interface DetailedStats {
  status: 'ok' | 'no_db_bound';
  window: StatsWindow;
  generated_at: string;
  totals: { total_rows: number; first_ts: string | null; last_ts: string | null };
  exports_by_format: Array<{ format: string; count: number }>;
  steps: Array<{ step_id: string; count: number }>;
  versions: Array<{ app_version: string; count: number }>;
}

const STEP_TITLE_KEYS: Record<string, string> = {
  step_1: 'case.steps.1',
  step_2: 'case.steps.2',
  step_3: 'case.steps.3',
  step_4: 'case.steps.4',
  step_5: 'stats.step.step_5'
};

const EXPORT_FORMAT_KEYS: Record<string, string> = {
  pdf: 'stats.exports.pdf',
  html: 'stats.exports.html',
  backup: 'stats.exports.backup'
};

export function getStepTitleKey(stepId: string): string | null {
  return STEP_TITLE_KEYS[stepId] ?? null;
}

export function getExportFormatKey(format: string): string | null {
  return EXPORT_FORMAT_KEYS[format] ?? null;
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
