import type { AttachmentMime, OarCaseData } from './schema';

export interface VaultRamState {
  key: CryptoKey;
  salt: Uint8Array<ArrayBuffer>;
  iterations: number;
  data: OarCaseData;
}

export class VaultRamSession {
  private current: VaultRamState | null = null;

  unlock(state: VaultRamState): void {
    this.wipe();
    this.current = state;
  }

  get(): VaultRamState | null {
    return this.current;
  }

  isUnlocked(): boolean {
    return this.current !== null;
  }

  updateData(data: OarCaseData): void {
    if (!this.current) return;
    this.current = { ...this.current, data };
  }

  wipe(): void {
    if (!this.current) return;
    this.current.salt.fill(0);
    this.current = null;
  }
}

interface UrlOps {
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
}

const DEFAULT_URL_OPS: UrlOps = {
  createObjectURL: (blob) => URL.createObjectURL(blob),
  revokeObjectURL: (url) => URL.revokeObjectURL(url)
};

export class PreviewUrlPool {
  private readonly urls = new Map<string, string>();
  private readonly ops: UrlOps;

  constructor(ops: UrlOps = DEFAULT_URL_OPS) {
    this.ops = ops;
  }

  set(id: string, bytes: Uint8Array<ArrayBuffer>, mime: AttachmentMime): string {
    this.revoke(id);
    const blob = new Blob([bytes], { type: mime });
    const url = this.ops.createObjectURL(blob);
    this.urls.set(id, url);
    return url;
  }

  get(id: string): string | undefined {
    return this.urls.get(id);
  }

  revoke(id: string): void {
    const existing = this.urls.get(id);
    if (!existing) return;
    this.urls.delete(id);
    try {
      this.ops.revokeObjectURL(existing);
    } catch {
      // ignore revoke errors
    }
  }

  revokeAll(): void {
    const list = Array.from(this.urls.values());
    this.urls.clear();
    for (const url of list) {
      try {
        this.ops.revokeObjectURL(url);
      } catch {
        // ignore revoke errors
      }
    }
  }

  snapshot(): Record<string, string> {
    return Object.fromEntries(this.urls.entries());
  }

  size(): number {
    return this.urls.size;
  }
}
