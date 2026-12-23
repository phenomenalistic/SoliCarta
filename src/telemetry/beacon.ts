import type { Lang } from '../engine/schema';

export interface TelemetryEvent {
  ts: string;
  event: 'app_open' | 'scenario_start' | 'card_shown' | 'officer_reply' | 'feedback' | 'case_export';
  module: 'emergency' | 'case';
  scenario_id?: string;
  step_id?: string;
  outcome?: string;
  lang: Lang;
  app_version: string;
}

const QUEUE_KEY = 'solicarta_telemetry_queue_v1';
const APP_VERSION = '0.1.0';

function readQueue(): TelemetryEvent[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as TelemetryEvent[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(items: TelemetryEvent[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-50)));
  } catch {
    // ignore storage quota
  }
}

export function trackEvent(payload: Omit<TelemetryEvent, 'ts' | 'app_version'>): void {
  const queue = readQueue();
  queue.push({ ...payload, ts: new Date().toISOString(), app_version: APP_VERSION });
  saveQueue(queue);
  void flushTelemetry();
}

export async function flushTelemetry(): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.onLine) return;
  const queue = readQueue();
  if (queue.length === 0) return;

  try {
    const res = await fetch('/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: queue }),
      keepalive: true
    });
    if (res.ok) saveQueue([]);
  } catch {
    // retry when back online
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void flushTelemetry();
  });
}
