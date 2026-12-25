import type { OarCaseData } from './schema';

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
