import { encryptCaseWithKey } from './crypto';
import type { EncryptedEnvelope, OarCaseData } from './schema';
import type { VaultRamState } from './session';
import { saveVaultEnvelope } from './storage';

export class DebouncedSaveQueue<T> {
  private pending: T | null = null;
  private hasPending = false;
  private lastFailed: T | null = null;
  private hasLastFailed = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private chain: Promise<void> = Promise.resolve();
  private activeWrites = 0;

  constructor(
    private readonly persist: (data: T) => Promise<void>,
    private readonly delayMs = 400,
    private readonly onSavingChange?: (saving: boolean) => void,
    private readonly onErrorChange?: (failed: boolean) => void
  ) {}

  schedule(next: T): void {
    this.pending = next;
    this.hasPending = true;
    this.lastFailed = null;
    this.hasLastFailed = false;
    this.onSavingChange?.(true);
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, this.delayMs);
  }

  flush(): Promise<void> {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (!this.hasPending) return this.chain;

    this.chain = this.chain.then(async () => {
      while (this.hasPending) {
        const snapshot = this.pending as T;
        this.pending = null;
        this.hasPending = false;
        this.activeWrites += 1;
        this.onSavingChange?.(true);
        try {
          await this.persist(snapshot);
          this.lastFailed = null;
          this.hasLastFailed = false;
          this.onErrorChange?.(false);
        } catch {
          this.lastFailed = snapshot;
          this.hasLastFailed = true;
          this.onErrorChange?.(true);
        } finally {
          this.activeWrites -= 1;
        }
      }
      if (this.activeWrites === 0 && !this.hasPending && this.timer === null) {
        this.onSavingChange?.(false);
      }
    });

    return this.chain;
  }

  retry(fallback?: T): Promise<void> {
    if (!this.hasPending) {
      if (this.hasLastFailed) {
        this.pending = this.lastFailed;
        this.hasPending = true;
        this.lastFailed = null;
        this.hasLastFailed = false;
      } else if (fallback !== undefined) {
        this.pending = fallback;
        this.hasPending = true;
      }
    }
    return this.flush();
  }

  takePending(): T | null {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (!this.hasPending) return null;
    const snapshot = this.pending as T;
    this.pending = null;
    this.hasPending = false;
    if (this.activeWrites === 0) this.onSavingChange?.(false);
    return snapshot;
  }

  cancel(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.pending = null;
    this.hasPending = false;
    this.lastFailed = null;
    this.hasLastFailed = false;
    this.onSavingChange?.(false);
    this.onErrorChange?.(false);
  }

  whenIdle(): Promise<void> {
    return this.chain;
  }
}

export interface DetachedSaveSnapshot {
  data: OarCaseData;
  key: CryptoKey;
  saltCopy: Uint8Array<ArrayBuffer>;
  iterations: number;
}

export function detachPendingForQuickHide(
  queue: DebouncedSaveQueue<OarCaseData> | null,
  active: VaultRamState | null
): DetachedSaveSnapshot | null {
  const data = queue?.takePending() ?? null;
  if (!data || !active) return null;
  const saltCopy = new Uint8Array(new ArrayBuffer(active.salt.byteLength));
  saltCopy.set(active.salt);
  return { data, key: active.key, saltCopy, iterations: active.iterations };
}

export function flushDetachedSnapshot(
  snapshot: DetachedSaveSnapshot,
  queueIdle: Promise<void>,
  onSaved: (env: EncryptedEnvelope) => void
): Promise<void> {
  return queueIdle.then(async () => {
    try {
      const freshEnv = await encryptCaseWithKey(
        snapshot.data,
        snapshot.key,
        snapshot.saltCopy,
        snapshot.iterations
      );
      await saveVaultEnvelope(freshEnv);
      onSaved(freshEnv);
    } catch {
      // ignore background flush failure on quick hide
    } finally {
      snapshot.saltCopy.fill(0);
    }
  });
}
