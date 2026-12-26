import type { Lang } from '../engine/schema';

export type TelemetryEventName =
  | 'app_open'
  | 'case_start'
  | 'step_view'
  | 'case_export'
  | 'feedback';

export type TelemetryStepId = 'step_1' | 'step_2' | 'step_3' | 'step_4' | 'step_5';
export type TelemetryOutcome = 'new' | 'restore' | 'pdf' | 'html' | 'backup' | 'yes' | 'partial' | 'no';

export interface TelemetryEvent {
  ts: string;
  event: TelemetryEventName;
  module: 'case';
  step_id?: TelemetryStepId;
  outcome?: TelemetryOutcome;
  lang: Lang;
  app_version: string;
}

const QUEUE_KEY = 'solicarta_telemetry_queue_v1';
const APP_VERSION = '0.1.0';
const MAX_QUEUE_ITEMS = 60;
const MAX_BATCH_ITEMS = 25;
const MAX_BATCH_BYTES = 7000;

let flushing = false;

function readQueue(): TelemetryEvent[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as TelemetryEvent[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(items: TelemetryEvent[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-MAX_QUEUE_ITEMS)));
  } catch {
    // ignore storage quota
  }
}

export function sliceSafeBatch(queue: TelemetryEvent[]): { batch: TelemetryEvent[]; body: string } {
  const batch: TelemetryEvent[] = [];
  const encoder = new TextEncoder();

  for (const item of queue.slice(0, MAX_BATCH_ITEMS)) {
    const next = [...batch, item];
    const body = JSON.stringify({ events: next });
    if (encoder.encode(body).byteLength > MAX_BATCH_BYTES && batch.length > 0) {
      break;
    }
    batch.push(item);
  }

  return { batch, body: JSON.stringify({ events: batch }) };
}

export function trackEvent(payload: Omit<TelemetryEvent, 'ts' | 'app_version'>): void {
  const queue = readQueue();
  queue.push({ ...payload, ts: new Date().toISOString(), app_version: APP_VERSION });
  saveQueue(queue);
  void flushTelemetry();
}

export async function flushTelemetry(): Promise<void> {
  if (flushing || typeof navigator === 'undefined' || !navigator.onLine) return;
  const initial = readQueue();
  if (initial.length === 0) return;

  flushing = true;
  try {
    while (true) {
      const current = readQueue();
      if (current.length === 0) break;
      const { batch, body } = sliceSafeBatch(current);
      const res = await fetch('/api/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true
      });
      if (res.ok || res.status === 400 || res.status === 413) {
        saveQueue(readQueue().slice(batch.length));
      } else {
        break;
      }
    }
  } catch {
    // retry when back online
  } finally {
    flushing = false;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void flushTelemetry();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushTelemetry();
  });
}
