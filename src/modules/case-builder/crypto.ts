import {
  EncryptedEnvelopeSchema,
  OarCaseDataSchema,
  type EncryptedEnvelope,
  type OarCaseData
} from './schema';

export const PBKDF2_ITERATIONS = 210_000;
export const MIN_PIN_LENGTH = 4;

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

function getSubtle(): SubtleCrypto {
  if (!isWebCryptoAvailable()) throw new WebCryptoUnavailableError();
  return globalThis.crypto.subtle;
}

function allocBytes(length: number): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new ArrayBuffer(length));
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

export async function deriveAesKey(
  pin: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations = PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const rawPin = new TextEncoder().encode(pin);
  const baseKey = await subtle.importKey('raw', rawPin, 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptCaseWithKey(
  data: OarCaseData,
  key: CryptoKey,
  salt: Uint8Array<ArrayBuffer>,
  iterations = PBKDF2_ITERATIONS
): Promise<EncryptedEnvelope> {
  const subtle = getSubtle();
  const safeData = OarCaseDataSchema.parse(data);
  const iv = randomBytes(12);
  const plaintext = new TextEncoder().encode(JSON.stringify(safeData));
  const cipherBuf = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return {
    format: 'solicarta-vault',
    v: 1,
    kdf: 'PBKDF2-SHA256',
    iter: iterations,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(cipherBuf)),
    updatedAt: new Date().toISOString()
  };
}

export interface UnlockedVaultResult {
  data: OarCaseData;
  key: CryptoKey;
  salt: Uint8Array<ArrayBuffer>;
  iterations: number;
}

export async function encryptCaseWithPin(
  data: OarCaseData,
  pin: string,
  iterations = PBKDF2_ITERATIONS
): Promise<UnlockedVaultResult & { envelope: EncryptedEnvelope }> {
  const salt = randomBytes(16);
  const key = await deriveAesKey(pin, salt, iterations);
  const envelope = await encryptCaseWithKey(data, key, salt, iterations);
  return { data: OarCaseDataSchema.parse(data), key, salt, iterations, envelope };
}

export async function decryptEnvelopeWithPin(
  rawEnvelope: unknown,
  pin: string
): Promise<UnlockedVaultResult> {
  const parsed = EncryptedEnvelopeSchema.safeParse(rawEnvelope);
  if (!parsed.success) throw new CorruptedVaultError();

  const env = parsed.data;
  const salt = base64ToBytes(env.salt);
  const iv = base64ToBytes(env.iv);
  const ct = base64ToBytes(env.ct);
  if (salt.length < 8 || iv.length !== 12 || ct.length < 16) {
    throw new CorruptedVaultError();
  }

  const subtle = getSubtle();
  const key = await deriveAesKey(pin, salt, env.iter);

  let plainBuf: ArrayBuffer;
  try {
    plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  } catch {
    salt.fill(0);
    throw new WrongPinError();
  }

  try {
    const json = new TextDecoder().decode(plainBuf);
    const data = OarCaseDataSchema.parse(JSON.parse(json));
    return { data, key, salt, iterations: env.iter };
  } catch {
    salt.fill(0);
    throw new CorruptedVaultError();
  }
}
