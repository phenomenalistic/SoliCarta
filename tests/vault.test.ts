import { describe, expect, it } from 'vitest';
import {
  bytesToBase64,
  deriveAesKey,
  randomBytes,
  CorruptedVaultError,
  PBKDF2_ITERATIONS,
  WrongPinError,
  decryptEnvelopeWithPin,
  encryptCaseWithKey,
  encryptCaseWithPin
} from '../src/modules/case-builder/crypto';
import {
  analyzeCaseGaps,
  sortIncidentsChronologically
} from '../src/modules/case-builder/gapChecker';
import { createEmptyCase, type OarCaseData } from '../src/modules/case-builder/schema';
import { VaultRamSession } from '../src/modules/case-builder/session';
import { parseBackupFile, serializeBackupFile } from '../src/modules/case-builder/storage';

function sampleCompleteCase(): OarCaseData {
  const data = createEmptyCase();
  data.profile = {
    fullNameOrAlias: 'A.S.',
    nationality: 'Russia',
    dob: '1993-04-12',
    spainEntryDate: '2025-11-10',
    docStatus: 'hoja_blanca',
    nieOrExp: 'Y9876543Z',
    cityInSpain: 'Madrid',
    interviewDate: '2026-02-15',
    vulnerabilityOrHealth: 'Anxiety and trauma after family conversion pressure'
  };
  data.grounds = {
    categories: ['psg_lgtbi'],
    persecutorType: 'both',
    persecutorActors: ['state_laws', 'family'],
    persecutionForms: ['concealment', 'conversion_family'],
    stateProtectionTried: 'yes_refused',
    stateProtectionDetails: 'Local police refused to register the assault report and threatened prosecution under national laws.',
    internalFlightReason: 'National legislation and centralized police registries apply across all regions of the country.'
  };
  data.incidents = [
    {
      id: 'i1',
      date: '2025-05-03',
      datePrecision: 'exact',
      place: 'Saint Petersburg',
      actor: 'Unidentified group near apartment',
      facts: 'Targeted physical attack with explicit LGTBI slurs resulting in bruises and broken glasses.',
      policeResponse: 'Went to district station; duty officer refused to issue a written receipt.',
      evidenceNote: 'Emergency room clinic note and photos.'
    },
    {
      id: 'i2',
      date: '2025-09-20',
      datePrecision: 'approx',
      place: 'Saint Petersburg',
      actor: 'Local police inspector',
      facts: 'Repeated phone threats and summons warning of criminal charges if activism continued.',
      policeResponse: 'Persecutor was state police; filing complaint was unsafe.',
      evidenceNote: 'Call log screenshots and witness statement.'
    }
  ];
  data.evidence.identity_docs = 'have';
  data.evidence.asylum_papers = 'have';
  data.evidence.digital_proof = 'have';
  return data;
}

describe('Crypto Vault (Web Crypto AES-256-GCM + PBKDF2)', () => {
  it('encrypts and decrypts an OAR dossier with a non-extractable key and Zero-PII ciphertext', async () => {
    const sample = sampleCompleteCase();
    const created = await encryptCaseWithPin(sample, '7391-safe');

    expect(created.key.extractable).toBe(false);
    expect(created.envelope.format).toBe('solicarta-vault');
    expect(created.envelope.kdf).toBe('PBKDF2-SHA256');
    expect(created.envelope.iter).toBe(PBKDF2_ITERATIONS);

    const rawJson = serializeBackupFile(created.envelope);
    expect(rawJson).not.toContain('Saint Petersburg');
    expect(rawJson).not.toContain('Y9876543Z');
    expect(rawJson).not.toContain('7391-safe');

    const parsedBackup = parseBackupFile(rawJson);
    expect(parsedBackup).not.toBeNull();

    const unlocked = await decryptEnvelopeWithPin(parsedBackup, '7391-safe');
    expect(unlocked.data).toEqual(sample);
    expect(unlocked.key.extractable).toBe(false);
  });

  it('rejects an incorrect PIN with WrongPinError', async () => {
    const sample = sampleCompleteCase();
    const created = await encryptCaseWithPin(sample, 'correct-pin');
    await expect(decryptEnvelopeWithPin(created.envelope, 'wrong-pin')).rejects.toBeInstanceOf(
      WrongPinError
    );
  });

  it('detects tampered ciphertext and rejects corrupted backup envelopes', async () => {
    const sample = sampleCompleteCase();
    const created = await encryptCaseWithPin(sample, '2468');
    const tampered = {
      ...created.envelope,
      ct: created.envelope.ct.slice(0, -2) + (created.envelope.ct.endsWith('A=') ? 'B=' : 'A=')
    };
    await expect(decryptEnvelopeWithPin(tampered, '2468')).rejects.toBeInstanceOf(WrongPinError);
    await expect(decryptEnvelopeWithPin({ format: 'bad' }, '2468')).rejects.toBeInstanceOf(
      CorruptedVaultError
    );
    expect(parseBackupFile('not-json')).toBeNull();
  });

  it('generates a fresh random 12-byte IV on every re-encryption', async () => {
    const sample = sampleCompleteCase();
    const created = await encryptCaseWithPin(sample, '9012');
    const env1 = await encryptCaseWithKey(sample, created.key, created.salt, created.iterations);
    const env2 = await encryptCaseWithKey(sample, created.key, created.salt, created.iterations);
    expect(env1.iv).not.toBe(env2.iv);
    expect(env1.ct).not.toBe(env2.ct);
  });

  it('wipes key reference and zeroes salt bytes in RAM on Quick Hide', async () => {
    const sample = sampleCompleteCase();
    const created = await encryptCaseWithPin(sample, '5555');
    const session = new VaultRamSession();

    session.unlock({
      key: created.key,
      salt: created.salt,
      iterations: created.iterations,
      data: created.data
    });
    expect(session.isUnlocked()).toBe(true);
    expect(created.salt.some((b) => b !== 0)).toBe(true);

    session.wipe();
    expect(session.isUnlocked()).toBe(false);
    expect(session.get()).toBeNull();
    expect(created.salt.every((b) => b === 0)).toBe(true);
  });
});

describe('OAR Auto Gap Checker & Chronology', () => {
  it('flags critical gaps on an empty dossier', () => {
    const report = analyzeCaseGaps(createEmptyCase());
    const codes = report.gaps.map((g) => g.code);
    expect(codes).toContain('missing_origin');
    expect(codes).toContain('missing_grounds');
    expect(codes).toContain('missing_state_protection');
    expect(codes).toContain('no_incidents');
    expect(report.criticalCount).toBe(4);
    expect(report.scorePct).toBeLessThan(50);
  });

  it('returns 100% readiness and 0 gaps on a complete OAR case', () => {
    const report = analyzeCaseGaps(sampleCompleteCase());
    expect(report.gaps).toEqual([]);
    expect(report.criticalCount).toBe(0);
    expect(report.scorePct).toBe(100);
  });

  it('detects missing dates, unsorted timeline, and >12m arrival delay, and sorts chronologically', () => {
    const data = sampleCompleteCase();
    data.profile.spainEntryDate = '2026-12-01';
    data.incidents = [
      { ...data.incidents[1], id: 'late', date: '2025-02-10' },
      { ...data.incidents[0], id: 'early', date: '2024-06' },
      { ...data.incidents[0], id: 'undated', date: '' }
    ];

    const report = analyzeCaseGaps(data);
    const codes = report.gaps.map((g) => g.code);
    expect(codes).toContain('incident_missing_date');
    expect(codes).toContain('incidents_unsorted');
    expect(codes).toContain('entry_delay_gap');

    const sorted = sortIncidentsChronologically(data.incidents);
    expect(sorted.map((i) => i.id)).toEqual(['early', 'late', 'undated']);
  });
});

describe('Backwards Compatibility with earlier .solicarta v1 backups', () => {
  it('decrypts and upgrades raw v1 payloads missing newly added fields', async () => {
    const oldPayload = {
      version: 1,
      profile: {
        fullNameOrAlias: 'M.K.',
        nationality: 'Russia',
        dob: '',
        spainEntryDate: '2025-12-01',
        docStatus: 'none',
        nieOrExp: '',
        cityInSpain: '',
        interviewDate: ''
      },
      grounds: {
        categories: ['psg_lgtbi'],
        persecutorType: 'state',
        stateProtectionTried: 'police_are_persecutor',
        stateProtectionDetails: 'Police enforce discriminatory laws nationwide.',
        internalFlightReason: ''
      },
      incidents: [],
      evidence: {
        identity_docs: 'have',
        asylum_papers: 'missing',
        entry_proof: 'missing',
        police_reports: 'missing',
        medical_reports: 'missing',
        digital_proof: 'missing',
        witnesses: 'missing',
        ngo_or_media: 'missing'
      },
      evidenceNotes: ''
    };
    const salt = randomBytes(16);
    const iv = randomBytes(12);
    const key = await deriveAesKey('1234', salt, 10000);
    const ct = await globalThis.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(oldPayload))
    );
    const envelope = {
      format: 'solicarta-vault',
      v: 1,
      kdf: 'PBKDF2-SHA256',
      iter: 10000,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(ct)),
      updatedAt: '2026-12-25T10:39:14.719Z'
    };
    const unlocked = await decryptEnvelopeWithPin(envelope, '1234');
    expect(unlocked.data.profile.vulnerabilityOrHealth).toBe('');
    expect(unlocked.data.grounds.persecutorActors).toEqual([]);
    expect(unlocked.data.grounds.persecutionForms).toEqual([]);
    expect(unlocked.data.evidence.partner_or_membership).toBe('missing');
    expect(unlocked.data.evidence.guarantors_ngo).toBe('missing');
    expect(unlocked.data.evidence.identity_docs).toBe('have');
  });
});

describe('Encrypted Binary Attachments & Memory URL Pool', () => {
  it('encrypts and decrypts binary photo/PDF payloads with fresh IVs and rejects wrong key or tampering', async () => {
    const {
      encryptBinaryWithKey,
      decryptBinaryWithKey
    } = await import('../src/modules/case-builder/crypto');

    const salt1 = randomBytes(16);
    const key1 = await deriveAesKey('pin-alpha', salt1, 10000);
    const key2 = await deriveAesKey('pin-beta', randomBytes(16), 10000);

    const payload = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 99, 42, 7]);
    const rec1 = await encryptBinaryWithKey(payload, key1);
    const rec2 = await encryptBinaryWithKey(payload, key1);

    expect(rec1.iv.length).toBe(12);
    expect(Array.from(rec1.iv)).not.toEqual(Array.from(rec2.iv));

    const plain = await decryptBinaryWithKey(rec1, key1);
    expect(Array.from(plain)).toEqual(Array.from(payload));

    await expect(decryptBinaryWithKey(rec1, key2)).rejects.toBeInstanceOf(WrongPinError);

    const tamperedCt = new Uint8Array(rec1.ct.slice(0));
    tamperedCt[tamperedCt.length - 1] ^= 0xff;
    await expect(
      decryptBinaryWithKey({ iv: rec1.iv, ct: tamperedCt.buffer }, key1)
    ).rejects.toBeInstanceOf(WrongPinError);
  });

  it('tracks and revokes all ObjectURLs immediately on replace, remove, and revokeAll (Quick Hide)', async () => {
    const { PreviewUrlPool } = await import('../src/modules/case-builder/session');
    let counter = 0;
    const revoked: string[] = [];
    const pool = new PreviewUrlPool({
      createObjectURL: () => `blob:mem-${++counter}`,
      revokeObjectURL: (u) => { revoked.push(u); }
    });

    const bytes = new Uint8Array(new ArrayBuffer(4));
    const u1 = pool.set('a1', bytes, 'image/jpeg');
    const u2 = pool.set('a2', bytes, 'image/jpeg');
    expect(pool.size()).toBe(2);

    const u1New = pool.set('a1', bytes, 'image/jpeg');
    expect(u1New).not.toBe(u1);
    expect(revoked).toEqual([u1]);

    pool.revoke('a2');
    expect(revoked).toEqual([u1, u2]);
    expect(pool.size()).toBe(1);

    pool.revokeAll();
    expect(pool.size()).toBe(0);
    expect(pool.snapshot()).toEqual({});
    expect(revoked).toEqual([u1, u2, u1New]);
  });

  it('computes Canvas resize dimensions bounded to 1280px without upscaling small images', async () => {
    const { fitDimensions } = await import('../src/modules/case-builder/media');
    expect(fitDimensions(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
    expect(fitDimensions(1500, 3000, 1280)).toEqual({ width: 640, height: 1280 });
    expect(fitDimensions(800, 600, 1280)).toEqual({ width: 800, height: 600 });
  });
});
