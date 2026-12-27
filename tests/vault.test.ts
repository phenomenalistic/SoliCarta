import { describe, expect, it } from 'vitest';
import {
  bytesToBase64,
  deriveAesKey,
  randomBytes,
  CorruptedVaultError,
  MIN_PIN_LENGTH,
  PBKDF2_ITERATIONS,
  evaluatePassphraseStrength,
  WrongPinError,
  decryptEnvelopeWithPin,
  encryptCaseWithKey,
  encryptCaseWithPin
} from '../src/modules/case-builder/crypto';
import {
  analyzeCaseGaps,
  isValidPartialDate,
  parsePartialDateMs,
  sortIncidentsChronologically
} from '../src/modules/case-builder/gapChecker';
import {
  createEmptyCase,
  OarCaseDataSchema,
  type OarCaseData
} from '../src/modules/case-builder/schema';
import { VaultRamSession } from '../src/modules/case-builder/session';
import { parseBackupFile, serializeBackupFile } from '../src/modules/case-builder/storage';

const FIXED_NOW_MS = Date.UTC(2026, 1, 1);

function sampleCompleteCase(): OarCaseData {
  const data = createEmptyCase();
  data.profile = {
    fullNameOrAlias: 'A.S.',
    chosenNameOrPronouns: 'Alex (they/them)',
    nationality: 'Russia',
    dob: '1993-04-12',
    spainEntryDate: '2025-11-10',
    docStatus: 'hoja_blanca',
    nieOrExp: 'Y9876543Z',
    oarCaseNumber: '2026/004512',
    cityInSpain: 'Madrid',
    notificationAddress: 'Calle Mayor 12, 28013 Madrid (empadronamiento)',
    familySummary: 'Partner in Spain; parents remain in home country.',
    travelRoute: 'Left 2025-11-08 via Istanbul to Madrid.',
    hasOtherEuVisa: 'no',
    schengenVisaCountry: '',
    delayReason: '',
    interviewDate: '2026-02-15',
    interviewLang: 'Russian',
    interviewerGenderPref: 'female',
    vulnerabilityOrHealth: 'Anxiety and trauma after family conversion pressure'
  };
  data.grounds = {
    categories: ['psg_lgtbi'],
    persecutorType: 'both',
    persecutorActors: ['state_laws', 'family'],
    persecutionForms: ['concealment', 'conversion_family'],
    stateProtectionTried: 'yes_refused',
    stateProtectionDetails: 'Local police refused to register the assault report and threatened prosecution under national laws.',
    internalFlightReason: 'National legislation and centralized police registries apply across all regions of the country.',
    surPlaceDetails: 'Public participation in community support events in Madrid.',
    returnFearDetails: 'High personal risk of detention and prosecution under anti-LGBTQ laws and family violence.',
    sogiescTrajectory: 'Forced concealment since youth under threat of family pressure and legal penalties.',
    delayedDisclosureReason: ''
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
      evidenceNote: 'Emergency room clinic note and photos.',
      sourceType: 'firsthand',
      witnesses: 'Neighbor K.M. who called the ambulance.'
    },
    {
      id: 'i2',
      date: '2025-09-20',
      datePrecision: 'approx',
      place: 'Saint Petersburg',
      actor: 'Local police inspector',
      facts: 'Repeated phone threats and summons warning of criminal charges if activism continued.',
      policeResponse: 'Persecutor was state police; filing complaint was unsafe.',
      evidenceNote: 'Call log screenshots and witness statement.',
      sourceType: 'firsthand',
      witnesses: ''
    }
  ];
  data.evidence.identity_docs = 'have';
  data.evidence.asylum_papers = 'have';
  data.evidence.digital_proof = 'have';
  data.missingEvidenceReason =
    'Left urgently and cleared sensitive chats before crossing border control out of fear of inspection.';
  return data;
}

describe('Crypto Vault (Web Crypto AES-256-GCM + PBKDF2)', () => {
  it('encrypts and decrypts an OAR dossier with a non-extractable key and Zero-PII ciphertext', async () => {
    const sample = sampleCompleteCase();
    const created = await encryptCaseWithPin(sample, '7391-safe');

    expect(created.key.extractable).toBe(false);
    expect(created.envelope.format).toBe('foliario-vault');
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

  it('survives synchronous salt wipe race condition during encryptCaseWithKey', async () => {
    const sample = sampleCompleteCase();
    const created = await encryptCaseWithPin(sample, 'race-safe-2026', 10000);
    const pendingEnv = encryptCaseWithKey(sample, created.key, created.salt, created.iterations);
    // Simulate Quick Hide calling session.wipe() while AES-GCM encryption is in flight
    created.salt.fill(0);
    const envelope = await pendingEnv;
    const unlocked = await decryptEnvelopeWithPin(envelope, 'race-safe-2026');
    expect(unlocked.data).toEqual(sample);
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

describe('OAR Auto Gap Checker & Chronology (EU Pact 2026 Rules)', () => {
  it('flags all 5 critical gaps on an empty dossier', () => {
    const report = analyzeCaseGaps(createEmptyCase(), FIXED_NOW_MS);
    const codes = report.gaps.map((g) => g.code);
    expect(codes).toContain('missing_origin');
    expect(codes).toContain('missing_grounds');
    expect(codes).toContain('missing_state_protection');
    expect(codes).toContain('missing_return_fear');
    expect(codes).toContain('no_incidents');
    expect(report.criticalCount).toBe(5);
    expect(report.filledSections).toBe(0);
    expect(report.totalSections).toBe(5);
    expect(report.scorePct).toBe(0);
  });

  it('returns 100% readiness and 0 gaps on a complete OAR case', () => {
    const report = analyzeCaseGaps(sampleCompleteCase(), FIXED_NOW_MS);
    expect(report.gaps).toEqual([]);
    expect(report.criticalCount).toBe(0);
    expect(report.filledSections).toBe(5);
    expect(report.totalSections).toBe(5);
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

    const report = analyzeCaseGaps(data, FIXED_NOW_MS);
    const codes = report.gaps.map((g) => g.code);
    expect(codes).toContain('incident_missing_date');
    expect(codes).toContain('incidents_unsorted');
    expect(codes).toContain('entry_delay_gap');

    const sorted = sortIncidentsChronologically(data.incidents);
    expect(sorted.map((i) => i.id)).toEqual(['early', 'late', 'undated']);
  });

  it('evaluates the 5 Sprint 10 legal gap rules deterministically', () => {
    const nowMs = Date.UTC(2026, 2, 15); // 2026-03-15

    // 1. missing_return_fear (critical, step 2)
    const noFear = sampleCompleteCase();
    noFear.grounds.returnFearDetails = 'too short';
    const fearGap = analyzeCaseGaps(noFear, nowMs).gaps.find((g) => g.code === 'missing_return_fear');
    expect(fearGap?.severity).toBe('critical');
    expect(fearGap?.step).toBe(2);

    // 2. late_filing_unexplained (warning, step 1)
    const late = sampleCompleteCase();
    late.profile.spainEntryDate = '2026-01-10'; // 64 days before 2026-03-15
    late.profile.docStatus = 'none';
    late.profile.delayReason = '';
    expect(analyzeCaseGaps(late, nowMs).gaps.map((g) => g.code)).toContain('late_filing_unexplained');

    late.profile.delayReason = 'Could not get cita previa slots for two months.';
    expect(analyzeCaseGaps(late, nowMs).gaps.map((g) => g.code)).not.toContain('late_filing_unexplained');

    late.profile.delayReason = '';
    late.profile.spainEntryDate = '2026-03-01'; // 14 days <= 30
    expect(analyzeCaseGaps(late, nowMs).gaps.map((g) => g.code)).not.toContain('late_filing_unexplained');

    // 3. dublin_visa_notice (warning, step 1)
    const dublin = sampleCompleteCase();
    dublin.profile.hasOtherEuVisa = 'yes';
    dublin.profile.schengenVisaCountry = 'France';
    expect(analyzeCaseGaps(dublin, nowMs).gaps.map((g) => g.code)).toContain('dublin_visa_notice');

    // Explicit 'no' never triggers false Dublin warning even if text remains
    dublin.profile.hasOtherEuVisa = 'no';
    dublin.profile.schengenVisaCountry = 'France';
    expect(analyzeCaseGaps(dublin, nowMs).gaps.map((g) => g.code)).not.toContain('dublin_visa_notice');

    // Legacy vaults with 'unset' filter Spain and negative text answers
    dublin.profile.hasOtherEuVisa = 'unset';
    dublin.profile.schengenVisaCountry = 'France';
    expect(analyzeCaseGaps(dublin, nowMs).gaps.map((g) => g.code)).toContain('dublin_visa_notice');

    for (const safeVariant of ['Spain', 'España', 'espana', 'Испания', 'Іспанія', 'Espagne', 'إسبانيا', 'no', 'нет', 'не было', 'ні', 'none']) {
      dublin.profile.schengenVisaCountry = safeVariant;
      expect(analyzeCaseGaps(dublin, nowMs).gaps.map((g) => g.code)).not.toContain('dublin_visa_notice');
    }

    // 4. missing_notification_address (warning, step 1)
    const noAddr = sampleCompleteCase();
    noAddr.profile.notificationAddress = '';
    noAddr.profile.cityInSpain = '';
    expect(analyzeCaseGaps(noAddr, nowMs).gaps.map((g) => g.code)).toContain('missing_notification_address');

    noAddr.profile.cityInSpain = 'Barcelona';
    expect(analyzeCaseGaps(noAddr, nowMs).gaps.map((g) => g.code)).not.toContain('missing_notification_address');

    // 5. missing_evidence_unexplained (warning, step 4)
    // Unmarked ('unset') checklist items do NOT falsely trigger missing_evidence_unexplained when evidence exists
    const noMissReason = sampleCompleteCase();
    noMissReason.missingEvidenceReason = '';
    expect(analyzeCaseGaps(noMissReason, nowMs).gaps.map((g) => g.code)).not.toContain('missing_evidence_unexplained');

    // Explicitly marking >= 2 items as 'missing' requires explanation
    noMissReason.evidence.police_reports = 'missing';
    noMissReason.evidence.medical_reports = 'missing';
    expect(analyzeCaseGaps(noMissReason, nowMs).gaps.map((g) => g.code)).toContain('missing_evidence_unexplained');

    noMissReason.missingEvidenceReason = 'Border guards checked phones so messages were deleted before departure.';
    expect(analyzeCaseGaps(noMissReason, nowMs).gaps.map((g) => g.code)).not.toContain('missing_evidence_unexplained');
  });
});

describe('Backwards Compatibility with earlier .solicarta v1 backups & schemas', () => {
  it('parses legacy v1 case objects directly through OarCaseDataSchema with safe defaults for Sprint 10 fields', () => {
    const legacyRaw = {
      version: 1,
      profile: {
        fullNameOrAlias: 'L.P.',
        nationality: 'Venezuela',
        dob: '1990-02-02',
        spainEntryDate: '2025-10-01',
        docStatus: 'cita',
        nieOrExp: '',
        cityInSpain: 'Sevilla',
        interviewDate: '',
        vulnerabilityOrHealth: ''
      },
      grounds: {
        categories: ['political'],
        persecutorType: 'state',
        persecutorActors: ['police_security'],
        persecutionForms: ['threats_violence'],
        stateProtectionTried: 'police_are_persecutor',
        stateProtectionDetails: 'Security forces are responsible for the threats.',
        internalFlightReason: 'Countrywide surveillance.'
      },
      incidents: [
        {
          id: 'inc-old-1',
          date: '2025-07-01',
          datePrecision: 'exact',
          place: 'Caracas',
          actor: 'Officials',
          facts: 'Detained after peaceful protest and threatened with charges.',
          policeResponse: 'Police were the perpetrators.',
          evidenceNote: 'Release notice.'
        }
      ],
      evidence: {
        identity_docs: 'have',
        asylum_papers: 'missing',
        entry_proof: 'have',
        police_reports: 'missing',
        medical_reports: 'missing',
        digital_proof: 'missing',
        partner_or_membership: 'missing',
        guarantors_ngo: 'missing',
        witnesses: 'missing',
        ngo_or_media: 'missing'
      },
      evidenceNotes: ''
    };

    const parsed = OarCaseDataSchema.parse(legacyRaw);
    expect(parsed.version).toBe(1);
    expect(parsed.profile.chosenNameOrPronouns).toBe('');
    expect(parsed.profile.notificationAddress).toBe('');
    expect(parsed.profile.familySummary).toBe('');
    expect(parsed.profile.travelRoute).toBe('');
    expect(parsed.profile.schengenVisaCountry).toBe('');
    expect(parsed.profile.delayReason).toBe('');
    expect(parsed.profile.interviewLang).toBe('');
    expect(parsed.profile.interviewerGenderPref).toBe('any');
    expect(parsed.grounds.surPlaceDetails).toBe('');
    expect(parsed.grounds.returnFearDetails).toBe('');
    expect(parsed.grounds.sogiescTrajectory).toBe('');
    expect(parsed.grounds.delayedDisclosureReason).toBe('');
    expect(parsed.incidents[0].sourceType).toBe('firsthand');
    expect(parsed.incidents[0].witnesses).toBe('');
    expect(parsed.profile.oarCaseNumber).toBe('');
    expect(parsed.profile.hasOtherEuVisa).toBe('unset');
    expect(parsed.incidentDraft).toBeUndefined();
    expect(parsed.evidence.cita_attempts).toBe('unset');
    expect(parsed.missingEvidenceReason).toBe('');
  });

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
    expect(unlocked.data.profile.interviewerGenderPref).toBe('any');
    expect(unlocked.data.grounds.persecutorActors).toEqual([]);
    expect(unlocked.data.grounds.persecutionForms).toEqual([]);
    expect(unlocked.data.grounds.returnFearDetails).toBe('');
    expect(unlocked.data.profile.oarCaseNumber).toBe('');
    expect(unlocked.data.profile.hasOtherEuVisa).toBe('unset');
    expect(unlocked.data.evidence.partner_or_membership).toBe('unset');
    expect(unlocked.data.evidence.guarantors_ngo).toBe('unset');
    expect(unlocked.data.evidence.cita_attempts).toBe('unset');
    expect(unlocked.data.evidence.identity_docs).toBe('have');
    expect(unlocked.data.missingEvidenceReason).toBe('');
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

describe('Debounced Vault Autosave Queue (Zero Typing Lag)', () => {
  it('coalesces a rapid burst of edits into a single persist and flushes immediately on demand', async () => {
    const { DebouncedSaveQueue } = await import('../src/modules/case-builder/vaultSaveQueue');
    const persisted: string[] = [];
    const savingStates: boolean[] = [];

    const queue = new DebouncedSaveQueue<string>(
      async (val) => {
        persisted.push(val);
      },
      60,
      (s) => savingStates.push(s)
    );

    // 50 rapid keystrokes coalesce into 1 scheduled write
    for (let i = 1; i <= 50; i += 1) {
      queue.schedule(`draft-${i}`);
    }
    expect(persisted).toEqual([]);

    // Explicit flush writes the latest snapshot immediately without waiting for timer
    await queue.flush();
    expect(persisted).toEqual(['draft-50']);
    expect(savingStates[0]).toBe(true);
    expect(savingStates[savingStates.length - 1]).toBe(false);

    // Timer-driven coalescing also produces exactly 1 write
    queue.schedule('timer-1');
    queue.schedule('timer-2');
    queue.schedule('timer-3');
    await new Promise((r) => setTimeout(r, 95));
    await queue.whenIdle();
    expect(persisted).toEqual(['draft-50', 'timer-3']);
  });

  it('detaches pending snapshot with a cloned salt for safe background save on Quick Hide', async () => {
    const { DebouncedSaveQueue, detachPendingForQuickHide } = await import(
      '../src/modules/case-builder/vaultSaveQueue'
    );
    const created = await encryptCaseWithPin(createEmptyCase(), '4321', 10000);
    const session = new VaultRamSession();
    session.unlock({
      key: created.key,
      salt: created.salt,
      iterations: created.iterations,
      data: created.data
    });

    const queue = new DebouncedSaveQueue<OarCaseData>(async () => {}, 400);
    const edited = { ...created.data, evidenceNotes: 'unsaved-final-char' };
    queue.schedule(edited);

    const detached = detachPendingForQuickHide(queue, session.get());
    session.wipe();

    expect(detached).not.toBeNull();
    expect(detached?.data.evidenceNotes).toBe('unsaved-final-char');
    // Session salt is wiped to zero, while detached salt copy retains original bytes until flushed
    expect(created.salt.every((b) => b === 0)).toBe(true);
    expect(detached?.saltCopy.some((b) => b !== 0)).toBe(true);
    detached?.saltCopy.fill(0);
  });
});

describe('Strict Partial Date Validation & Save Error Recovery (Sprint 14)', () => {
  it('accepts valid ISO and European partial dates and rejects impossible calendar dates', () => {
    expect(isValidPartialDate('14.10.2025')).toBe(true);
    expect(isValidPartialDate('2025-10-14')).toBe(true);
    expect(isValidPartialDate('2024-02-29')).toBe(true);
    expect(isValidPartialDate('10.2025')).toBe(true);
    expect(isValidPartialDate('2025-10')).toBe(true);
    expect(isValidPartialDate('2025')).toBe(true);
    expect(parsePartialDateMs('14.10.2025')).toBe(parsePartialDateMs('2025-10-14'));

    expect(isValidPartialDate('2025-13-45')).toBe(false);
    expect(isValidPartialDate('2025-02-29')).toBe(false);
    expect(isValidPartialDate('31.04.2025')).toBe(false);
    expect(isValidPartialDate('99.99.2025')).toBe(false);
    expect(isValidPartialDate('')).toBe(false);
    expect(parsePartialDateMs('2025-13-45')).toBeNull();
  });

  it('surfaces save errors from DebouncedSaveQueue and recovers cleanly on retry()', async () => {
    const { DebouncedSaveQueue } = await import('../src/modules/case-builder/vaultSaveQueue');
    let shouldFail = true;
    const saved: string[] = [];
    const errors: boolean[] = [];

    const queue = new DebouncedSaveQueue<string>(
      async (val) => {
        if (shouldFail) throw new Error('QuotaExceededError');
        saved.push(val);
      },
      20,
      undefined,
      (failed) => errors.push(failed)
    );

    queue.schedule('important-note');
    await queue.flush();
    expect(saved).toEqual([]);
    expect(errors[errors.length - 1]).toBe(true);

    shouldFail = false;
    await queue.retry();
    expect(saved).toEqual(['important-note']);
    expect(errors[errors.length - 1]).toBe(false);
  });
});

describe('Sprint 16: Passphrase Strength & Direct Gap Field Jump', () => {
  it('sets MIN_PIN_LENGTH to 4 and classifies weak, medium, and strong passphrases', () => {
    expect(MIN_PIN_LENGTH).toBe(4);
    expect(evaluatePassphraseStrength('1234')).toBe('weak');
    expect(evaluatePassphraseStrength('12345')).toBe('weak');
    expect(evaluatePassphraseStrength('1234567')).toBe('weak');
    expect(evaluatePassphraseStrength('abcde')).toBe('weak');
    expect(evaluatePassphraseStrength('abcdef')).toBe('medium');
    expect(evaluatePassphraseStrength('12345678')).toBe('medium');
    expect(evaluatePassphraseStrength('onlyletters')).toBe('medium');
    expect(evaluatePassphraseStrength('safe2026')).toBe('strong');
    expect(evaluatePassphraseStrength('Пароль!9')).toBe('strong');
    expect(evaluatePassphraseStrength('123456789012')).toBe('strong');
    expect(evaluatePassphraseStrength('longpassphrase')).toBe('strong');
  });

  it('assigns a non-empty fieldId matching DOM targets to every CaseGap', () => {
    const emptyReport = analyzeCaseGaps(createEmptyCase(), FIXED_NOW_MS);
    expect(emptyReport.gaps.length).toBeGreaterThan(0);
    for (const gap of emptyReport.gaps) {
      expect(gap.fieldId.trim().length).toBeGreaterThan(0);
      expect(gap.fieldId.startsWith('field-')).toBe(true);
    }

    const rich = sampleCompleteCase();
    rich.profile.spainEntryDate = '2025-11-10';
    rich.profile.docStatus = 'none';
    rich.profile.delayReason = '';
    rich.profile.hasOtherEuVisa = 'yes';
    rich.profile.notificationAddress = '';
    rich.profile.cityInSpain = '';
    rich.grounds.internalFlightReason = '';
    rich.incidents = [
      { ...rich.incidents[1], id: 'u1', date: '2025-09-01', facts: 'short', policeResponse: '' },
      { ...rich.incidents[0], id: 'u2', date: '2024-01-01', policeResponse: '' }
    ];
    rich.evidence.police_reports = 'missing';
    rich.evidence.medical_reports = 'missing';
    rich.missingEvidenceReason = '';

    const allReport = analyzeCaseGaps(rich, FIXED_NOW_MS);
    const byCode = Object.fromEntries(allReport.gaps.map((g) => [g.code, g.fieldId]));
    expect(byCode.late_filing_unexplained).toBe('field-delay-reason');
    expect(byCode.dublin_visa_notice).toBe('field-eu-visa');
    expect(byCode.missing_notification_address).toBe('field-notification-address');
    expect(byCode.missing_internal_flight).toBe('field-internal-flight');
    expect(byCode.incidents_unsorted).toBe('field-incident-list');
    expect(byCode.incident_thin_facts).toBe('field-incident-form');
    expect(byCode.missing_evidence_unexplained).toBe('field-missing-evidence');
  });
});
