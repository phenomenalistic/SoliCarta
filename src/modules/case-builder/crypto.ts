import {
  CorruptedVaultError,
  PBKDF2_ITERATIONS,
  WrongPinError,
  base64ToBytes,
  bytesToBase64,
  copyToOwnedBytes,
  getSubtle,
  randomBytes
} from './cryptoUtils';
import {
  BackupPayloadV2Schema,
  EncryptedEnvelopeSchema,
  OarCaseDataSchema,
  type BackupPayloadV2,
  type EncryptedEnvelope,
  type OarCaseData
} from './schema';

export * from './cryptoUtils';

export interface EncryptedBinaryRecord {
  iv: Uint8Array<ArrayBuffer>;
  ct: ArrayBuffer;
}

export interface UnlockedVaultResult {
  data: OarCaseData;
  attachments: Record<string, Uint8Array<ArrayBuffer>>;
  envelopeVersion: 1 | 2;
  key: CryptoKey;
  salt: Uint8Array<ArrayBuffer>;
  iterations: number;
}

export async function deriveAesKey(
  pin: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations = PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const baseKey = await subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptBinaryWithKey(
  bytes: Uint8Array,
  key: CryptoKey
): Promise<EncryptedBinaryRecord> {
  const subtle = getSubtle();
  const iv = randomBytes(12);
  const owned = copyToOwnedBytes(bytes);
  try {
    const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, key, owned);
    return { iv, ct };
  } finally {
    owned.fill(0);
  }
}

export async function decryptBinaryWithKey(
  record: { iv: Uint8Array; ct: ArrayBuffer },
  key: CryptoKey
): Promise<Uint8Array<ArrayBuffer>> {
  const subtle = getSubtle();
  const iv = copyToOwnedBytes(record.iv);
  if (iv.length !== 12 || record.ct.byteLength < 16) throw new CorruptedVaultError();
  try {
    const plain = await subtle.decrypt({ name: 'AES-GCM', iv }, key, record.ct);
    return new Uint8Array(plain);
  } catch {
    throw new WrongPinError();
  }
}

async function sealJsonEnvelope(
  v: 1 | 2,
  payload: unknown,
  key: CryptoKey,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<EncryptedEnvelope> {
  const saltB64 = bytesToBase64(salt);
  const subtle = getSubtle();
  const iv = randomBytes(12);
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuf = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return {
    format: 'foliario-vault',
    v,
    kdf: 'PBKDF2-SHA256',
    iter: iterations,
    salt: saltB64,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(cipherBuf)),
    updatedAt: new Date().toISOString()
  };
}

export async function encryptCaseWithKey(
  data: OarCaseData,
  key: CryptoKey,
  salt: Uint8Array<ArrayBuffer>,
  iterations = PBKDF2_ITERATIONS
): Promise<EncryptedEnvelope> {
  return sealJsonEnvelope(1, OarCaseDataSchema.parse(data), key, salt, iterations);
}

export async function encryptBackupV2WithKey(
  data: OarCaseData,
  attachments: Record<string, Uint8Array>,
  key: CryptoKey,
  salt: Uint8Array<ArrayBuffer>,
  iterations = PBKDF2_ITERATIONS
): Promise<EncryptedEnvelope> {
  const safeData = OarCaseDataSchema.parse(data);
  const encoded: Record<string, string> = {};
  for (const meta of safeData.attachments) {
    const raw = attachments[meta.id];
    if (raw) encoded[meta.id] = bytesToBase64(raw);
  }
  const payload: BackupPayloadV2 = { version: 2, caseData: safeData, attachments: encoded };
  return sealJsonEnvelope(2, payload, key, salt, iterations);
}

export async function encryptCaseWithPin(
  data: OarCaseData,
  pin: string,
  iterations = PBKDF2_ITERATIONS
): Promise<UnlockedVaultResult & { envelope: EncryptedEnvelope }> {
  const salt = randomBytes(16);
  const key = await deriveAesKey(pin, salt, iterations);
  const safeData = OarCaseDataSchema.parse(data);
  const envelope = await encryptCaseWithKey(safeData, key, salt, iterations);
  return { data: safeData, attachments: {}, envelopeVersion: 1, key, salt, iterations, envelope };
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
  if (salt.length < 8 || iv.length !== 12 || ct.length < 16) throw new CorruptedVaultError();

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
    const rawJson: unknown = JSON.parse(new TextDecoder().decode(plainBuf));
    if (env.v === 2) {
      const payload = BackupPayloadV2Schema.parse(rawJson);
      const attachments: Record<string, Uint8Array<ArrayBuffer>> = {};
      for (const [id, b64] of Object.entries(payload.attachments)) {
        attachments[id] = base64ToBytes(b64);
      }
      return { data: payload.caseData, attachments, envelopeVersion: 2, key, salt, iterations: env.iter };
    }
    const data = OarCaseDataSchema.parse(rawJson);
    return { data, attachments: {}, envelopeVersion: 1, key, salt, iterations: env.iter };
  } catch {
    salt.fill(0);
    throw new CorruptedVaultError();
  }
}
