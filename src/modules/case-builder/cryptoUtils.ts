export const PBKDF2_ITERATIONS = 210_000;
export const MIN_PIN_LENGTH = 4;

export type PassphraseStrength = 'weak' | 'medium' | 'strong';

export function evaluatePassphraseStrength(pin: string): PassphraseStrength {
  const len = pin.length;
  const digitsOnly = /^\d+$/.test(pin);
  if (len <= 5 || (digitsOnly && len <= 7)) return 'weak';
  const hasLetters = /\p{L}/u.test(pin);
  const hasDigitsOrSymbols = /[^\p{L}]/u.test(pin);
  if (len >= 12 || (len >= 8 && hasLetters && hasDigitsOrSymbols)) return 'strong';
  return 'medium';
}

export class WebCryptoUnavailableError extends Error {
  constructor() {
    super('Web Crypto API is unavailable in this browser context');
    this.name = 'WebCryptoUnavailableError';
  }
}

export class WrongPinError extends Error {
  constructor() {
    super('Incorrect PIN or authentication tag mismatch');
    this.name = 'WrongPinError';
  }
}

export class CorruptedVaultError extends Error {
  constructor() {
    super('Vault data is malformed or corrupted');
    this.name = 'CorruptedVaultError';
  }
}

export function isWebCryptoAvailable(): boolean {
  return Boolean(globalThis.crypto?.subtle && globalThis.crypto?.getRandomValues);
}

export function getSubtle(): SubtleCrypto {
  if (!isWebCryptoAvailable()) throw new WebCryptoUnavailableError();
  return globalThis.crypto.subtle;
}

export function allocBytes(length: number): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new ArrayBuffer(length));
}

export function copyToOwnedBytes(input: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = allocBytes(input.byteLength);
  out.set(input);
  return out;
}

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  if (!isWebCryptoAvailable()) throw new WebCryptoUnavailableError();
  const out = allocBytes(length);
  globalThis.crypto.getRandomValues(out);
  return out;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  try {
    const binary = atob(b64);
    const out = allocBytes(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    throw new CorruptedVaultError();
  }
}
