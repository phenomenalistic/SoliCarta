import { afterEach, describe, expect, it } from 'vitest';
import { loadDictionary, tEs } from '../src/engine/content';
import {
  bytesToBase64,
  decryptEnvelopeWithPin,
  deriveAesKey,
  encryptBackupV2WithKey,
  encryptBinaryWithKey,
  encryptCaseWithPin,
  randomBytes,
  WrongPinError
} from '../src/modules/case-builder/crypto';
import { analyzeCaseGaps } from '../src/modules/case-builder/gapChecker';
import {
  buildLawyerHtmlDossier,
  escapeHtml,
  safeDownloadName
} from '../src/modules/case-builder/htmlExport';
import { createEmptyCase, type OarCaseData } from '../src/modules/case-builder/schema';
import {
  deleteVaultEnvelope,
  loadVaultEnvelope,
  parseBackupFile,
  saveVaultEnvelope,
  serializeBackupFile
} from '../src/modules/case-builder/storage';
import {
  loadAllEncryptedAttachments,
  replaceAllEncryptedAttachments,
  saveEncryptedAttachment
} from '../src/modules/case-builder/attachmentStorage';

function createMockIndexedDB() {
  const stores = new Map<string, Map<string, unknown>>();
  const ensureStore = (name: string) => {
    let s = stores.get(name);
    if (!s) {
      s = new Map<string, unknown>();
      stores.set(name, s);
    }
    return s;
  };
  const makeReq = <T>(getter: () => T) => {
    const req: Record<string, unknown> = { result: undefined, error: null, onsuccess: null, onerror: null };
    queueMicrotask(() => {
      req.result = getter();
      if (typeof req.onsuccess === 'function') (req.onsuccess as () => void)();
    });
    return req;
  };

  const mockDb = {
    objectStoreNames: { contains: (name: string) => stores.has(name) },
    createObjectStore: (name: string) => ensureStore(name),
    close: () => {},
    transaction: (_names: string | string[]) => {
      const tx: Record<string, unknown> = { oncomplete: null, onerror: null, error: null };
      tx.objectStore = (name: string) => {
        const map = ensureStore(name);
        return {
          get: (k: string) => makeReq(() => map.get(k)),
          getAll: () => makeReq(() => Array.from(map.values())),
          put: (v: unknown, k: string) => { map.set(k, v); },
          delete: (k: string) => { map.delete(k); },
          clear: () => { map.clear(); }
        };
      };
      queueMicrotask(() => {
        if (typeof tx.oncomplete === 'function') (tx.oncomplete as () => void)();
      });
      return tx;
    }
  };

  return {
    stores,
    idb: {
      open: () => {
        const req: Record<string, unknown> = {
          result: mockDb,
          error: null,
          onupgradeneeded: null,
          onsuccess: null,
          onerror: null
        };
        queueMicrotask(() => {
          if (typeof req.onupgradeneeded === 'function') (req.onupgradeneeded as () => void)();
          if (typeof req.onsuccess === 'function') (req.onsuccess as () => void)();
        });
        return req;
      }
    }
  };
}

describe('Unified Encrypted Backup v2 & v1 Compatibility', () => {
  it('migrates a v1 .solicarta.json backup to v2 with encrypted photo and PDF attachments', async () => {
    // 1) Legacy v1 backup without attachments field
    const legacyV1Payload = {
      version: 1,
      profile: {
        fullNameOrAlias: 'I.V.',
        nationality: 'Belarus',
        dob: '1991-03-10',
        spainEntryDate: '2026-01-12',
        docStatus: 'hoja_blanca',
        nieOrExp: 'Y1122334K',
        cityInSpain: 'Valencia',
        interviewDate: ''
      },
      grounds: {
        categories: ['political'],
        persecutorType: 'state',
        stateProtectionTried: 'police_are_persecutor',
        stateProtectionDetails: 'Police arrested participants at a peaceful demonstration.',
        internalFlightReason: 'National police database applies countrywide.'
      },
      incidents: [
        {
          id: 'ep-1',
          date: '2025-11-05',
          datePrecision: 'exact',
          place: 'Minsk',
          actor: 'District police',
          facts: 'Detained for 72 hours and threatened with felony charges.',
          policeResponse: 'Police were the persecutor.',
          evidenceNote: 'Release slip and bruise photo.'
        }
      ],
      evidence: {
        identity_docs: 'have',
        asylum_papers: 'have',
        entry_proof: 'missing',
        police_reports: 'have',
        medical_reports: 'missing',
        digital_proof: 'have',
        witnesses: 'missing',
        ngo_or_media: 'missing'
      },
      evidenceNotes: ''
    };

    const salt = randomBytes(16);
    const iv = randomBytes(12);
    const key = await deriveAesKey('safe-2026', salt, 10000);
    const ct = await globalThis.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(legacyV1Payload))
    );
    const v1Json = JSON.stringify({
      format: 'solicarta-vault',
      v: 1,
      kdf: 'PBKDF2-SHA256',
      iter: 10000,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(ct)),
      updatedAt: '2026-01-15T12:00:00.000Z'
    });

    const parsedV1 = parseBackupFile(v1Json);
    expect(parsedV1?.v).toBe(1);

    const unlockedV1 = await decryptEnvelopeWithPin(parsedV1, 'safe-2026');
    expect(unlockedV1.envelopeVersion).toBe(1);
    expect(unlockedV1.data.attachments).toEqual([]);
    expect(unlockedV1.attachments).toEqual({});

    // 2) Add photo + PDF attachments and export unified v2 encrypted container
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 0xff, 0xd9]);
    const fakePdf = new TextEncoder().encode('%PDF-1.4\n%SoliCarta-Secret-Doc\n%%EOF');

    const upgraded: OarCaseData = {
      ...unlockedV1.data,
      attachments: [
        {
          id: 'att-photo-1',
          caption: 'Medical bruise photo SECRET-CAPTION',
          mime: 'image/jpeg',
          sizeBytes: fakeJpeg.byteLength,
          createdAt: '2026-01-16T10:00:00.000Z',
          episodeId: 'ep-1'
        },
        {
          id: 'att-pdf-1',
          caption: 'Police release slip',
          mime: 'application/pdf',
          sizeBytes: fakePdf.byteLength,
          createdAt: '2026-01-16T10:05:00.000Z',
          episodeId: 'ep-1',
          fileName: 'detention-slip.pdf'
        }
      ]
    };

    const envV2 = await encryptBackupV2WithKey(
      upgraded,
      { 'att-photo-1': fakeJpeg, 'att-pdf-1': fakePdf },
      unlockedV1.key,
      unlockedV1.salt,
      unlockedV1.iterations
    );
    expect(envV2.v).toBe(2);

    const serializedV2 = serializeBackupFile(envV2);
    // Zero-PII check: neither metadata nor binary payloads leak outside ciphertext
    expect(serializedV2).not.toContain('SECRET-CAPTION');
    expect(serializedV2).not.toContain('detention-slip.pdf');
    expect(serializedV2).not.toContain('SoliCarta-Secret-Doc');
    expect(serializedV2).not.toContain('Y1122334K');

    const parsedV2 = parseBackupFile(serializedV2);
    expect(parsedV2?.v).toBe(2);

    await expect(decryptEnvelopeWithPin(parsedV2, 'wrong-pin')).rejects.toBeInstanceOf(WrongPinError);

    const unlockedV2 = await decryptEnvelopeWithPin(parsedV2, 'safe-2026');
    expect(unlockedV2.envelopeVersion).toBe(2);
    expect(unlockedV2.data).toEqual(upgraded);
    expect(Array.from(unlockedV2.attachments['att-photo-1'])).toEqual(Array.from(fakeJpeg));
    expect(Array.from(unlockedV2.attachments['att-pdf-1'])).toEqual(Array.from(fakePdf));
  });

  it('excludes hidden LGTBI+ text when psg_lgtbi is unchecked, and only includes Section 5 when opted in', async () => {
    await loadDictionary('ru');
    const data = createEmptyCase();
    data.profile.nationality = 'Russia';
    data.profile.docStatus = 'none';
    data.grounds.categories = ['psg_gender'];
    data.grounds.sogiescTrajectory = 'SUPER-SENSITIVE-LGTBI-TRAJECTORY-SECRET';
    data.grounds.delayedDisclosureReason = 'SUPER-SENSITIVE-DISCLOSURE-SECRET';

    const analysis = analyzeCaseGaps(data);
    const defaultHtml = buildLawyerHtmlDossier({
      lang: 'ru',
      data,
      analysis,
      attachmentBytes: {},
      generatedDate: '2026-04-01'
    });

    expect(defaultHtml).not.toContain('SUPER-SENSITIVE-LGTBI-TRAJECTORY-SECRET');
    expect(defaultHtml).not.toContain('SUPER-SENSITIVE-DISCLOSURE-SECRET');
    expect(defaultHtml).not.toContain(tEs('case.print.sogiescSub'));
    expect(defaultHtml).not.toContain(tEs('case.print.sec5'));

    // With includeGaps: true, Section 5 is explicitly included for lawyer review
    const lawyerGapsHtml = buildLawyerHtmlDossier({
      lang: 'ru',
      data,
      analysis,
      attachmentBytes: {},
      generatedDate: '2026-04-01',
      includeGaps: true
    });
    expect(lawyerGapsHtml).toContain(tEs('case.print.sec5'));
    expect(lawyerGapsHtml).not.toContain('SUPER-SENSITIVE-LGTBI-TRAJECTORY-SECRET');

    // When psg_lgtbi IS selected, SOGIESC notes appear
    data.grounds.categories = ['psg_lgtbi'];
    const lgtbiHtml = buildLawyerHtmlDossier({
      lang: 'ru',
      data,
      analysis: analyzeCaseGaps(data),
      attachmentBytes: {},
      generatedDate: '2026-04-01'
    });
    expect(lgtbiHtml).toContain('SUPER-SENSITIVE-LGTBI-TRAJECTORY-SECRET');
    expect(lgtbiHtml).toContain('SUPER-SENSITIVE-DISCLOSURE-SECRET');
  });
});

describe('IndexedDB Vault & Attachments Wipe', () => {
  const originalIndexedDB = globalThis.indexedDB;

  afterEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      value: originalIndexedDB,
      configurable: true,
      writable: true
    });
  });

  it('stores encrypted vault and attachments separately and wipes both stores completely', async () => {
    const mock = createMockIndexedDB();
    Object.defineProperty(globalThis, 'indexedDB', {
      value: mock.idb,
      configurable: true,
      writable: true
    });

    const created = await encryptCaseWithPin(createEmptyCase(), '9876', 10000);
    await saveVaultEnvelope(created.envelope);

    const sealed = await encryptBinaryWithKey(new Uint8Array([1, 2, 3, 4]), created.key);
    await saveEncryptedAttachment({ id: 'att-1', iv: sealed.iv, ct: sealed.ct });

    expect(await loadVaultEnvelope()).not.toBeNull();
    expect(Object.keys(await loadAllEncryptedAttachments())).toEqual(['att-1']);

    // Restoring a v1 backup replaces attachments with empty list
    await replaceAllEncryptedAttachments([]);
    expect(await loadAllEncryptedAttachments()).toEqual({});

    // Re-add attachment, then trigger full wipe (Erase everything from device)
    await saveEncryptedAttachment({ id: 'att-2', iv: sealed.iv, ct: sealed.ct });
    expect(Object.keys(await loadAllEncryptedAttachments())).toEqual(['att-2']);

    await deleteVaultEnvelope();
    expect(await loadVaultEnvelope()).toBeNull();
    expect(await loadAllEncryptedAttachments()).toEqual({});
  });
});

describe('Standalone Bilingual Lawyer HTML Dossier & XSS Protection', () => {
  it('strictly escapes all user fields against XSS and embeds photos, PDF downloads, and episode links', async () => {
    await loadDictionary('ru');

    const xss1 = '<script>alert("xss1")</script>';
    const xss2 = '<img src=x onerror=alert(2)>';
    const xss3 = '" onclick="alert(3)" data-x=\'5\' `tick` &';

    const data = createEmptyCase();
    data.profile = {
      fullNameOrAlias: `Alice ${xss1}`,
      chosenNameOrPronouns: `Sasha (they) ${xss2}`,
      nationality: `Country ${xss2}`,
      dob: '1995-01-01',
      spainEntryDate: '2026-01-20',
      docStatus: 'hoja_blanca',
      nieOrExp: xss3,
      oarCaseNumber: '2026/009999',
      cityInSpain: `Madrid ${xss1}`,
      notificationAddress: `Calle Sol 5 ${xss3}`,
      familySummary: `Partner in Madrid ${xss1}`,
      travelRoute: `Via Warsaw ${xss2}`,
      hasOtherEuVisa: 'yes',
      schengenVisaCountry: `Poland ${xss1}`,
      delayReason: `Cita queue ${xss2}`,
      interviewDate: '2026-04-01',
      interviewLang: `Russian ${xss3}`,
      interviewerGenderPref: 'female',
      vulnerabilityOrHealth: `Health ${xss2}`
    };
    data.grounds = {
      categories: ['psg_lgtbi', 'race'],
      persecutorType: 'both',
      persecutorActors: ['police_security'],
      persecutionForms: ['threats_violence'],
      stateProtectionTried: 'yes_refused',
      stateProtectionDetails: `Refused protection ${xss1} ${xss3}`,
      internalFlightReason: `No safe region ${xss2}`,
      surPlaceDetails: `New laws passed ${xss1}`,
      returnFearDetails: `Risk of arrest upon return ${xss2} ${xss3}`,
      sogiescTrajectory: `Lived in concealment ${xss1}`,
      delayedDisclosureReason: `Trauma at arrival ${xss2}`
    };
    data.incidents = [
      {
        id: 'ep-late',
        date: '2025-11-10',
        datePrecision: 'exact',
        place: `CityB ${xss2}`,
        actor: `Officer ${xss1}`,
        facts: `Later threat ${xss3}`,
        policeResponse: `Denied ${xss1}`,
        evidenceNote: `Note ${xss2}`,
        sourceType: 'secondhand',
        witnesses: `Witness Maria ${xss1}`
      },
      {
        id: 'ep-early',
        date: '2025-05-01',
        datePrecision: 'approx',
        place: 'CityA',
        actor: 'Group',
        facts: 'Earlier assault incident with witnesses present at the scene.',
        policeResponse: 'No report accepted.',
        evidenceNote: 'Clinic photo.',
        sourceType: 'firsthand',
        witnesses: 'Neighbor Ivan'
      }
    ];
    data.evidence.cita_attempts = 'have';
    data.missingEvidenceReason = `Cleared phone at border ${xss1} ${xss2}`;
    data.evidenceNotes = `Notes ${xss1} ${xss2}`;
    data.attachments = [
      {
        id: 'p1',
        caption: `Photo caption ${xss1} ${xss3}`,
        mime: 'image/jpeg',
        sizeBytes: 1024,
        createdAt: '2026-01-21T08:00:00.000Z',
        episodeId: 'ep-early'
      },
      {
        id: 'd1',
        caption: `Medical report ${xss2}`,
        mime: 'application/pdf',
        sizeBytes: 2048,
        createdAt: '2026-01-21T08:10:00.000Z',
        episodeId: 'ep-late',
        fileName: 'evil"><script>alert(9)</script>.pdf'
      }
    ];

    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdfBytes = new TextEncoder().encode('%PDF-1.4\n%%EOF');

    const html = buildLawyerHtmlDossier({
      lang: 'ru',
      data,
      analysis: analyzeCaseGaps(data),
      attachmentBytes: { p1: jpegBytes, d1: pdfBytes },
      generatedDate: '2026-02-01'
    });

    // Only the single static print-button script is allowed
    const scriptTags = html.match(/<script\b/gi) ?? [];
    expect(scriptTags.length).toBe(1);
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x onerror');
    expect(html).not.toContain('" onclick="alert');

    // Escaped user payloads are preserved safely as visible text
    expect(html).toContain(escapeHtml(xss1));
    expect(html).toContain(escapeHtml(xss2));
    expect(html).toContain(escapeHtml(xss3));

    // Safe PDF download filename strips tags/quotes
    const dlName = safeDownloadName('evil"><script>alert(9)</script>.pdf', 'fallback.pdf');
    expect(dlName).not.toMatch(/[<>"']/);
    expect(dlName.endsWith('.pdf')).toBe(true);
    expect(html).toContain(`download="${dlName}"`);

    // Embedded base64 photo & PDF link + print button + chronological episode linking
    expect(html).toContain(`data:image/jpeg;base64,${bytesToBase64(jpegBytes)}`);
    expect(html).toContain(`data:application/pdf;base64,${bytesToBase64(pdfBytes)}`);
    expect(html).toContain('id="sc-print-btn"');
    expect(html).toContain('break-inside:avoid');
    expect(html).toContain('Anexo documental');
    // ep-early sorted first -> #1 (2025-05-01); ep-late sorted second -> #2 (2025-11-10)
    expect(html).toContain('#1 (2025-05-01)');
    expect(html).toContain('#2 (2025-11-10)');
    expect(html).toContain(tEs('case.print.disclaimer'));
    expect(html).not.toContain('case.print.disclaimer');
    expect(html).not.toContain('card.disclaimer');
    // Sprint 10 fields included and escaped properly
    expect(html).toContain('Garantías para la entrevista y vulnerabilidades');
    expect(html).toContain(`Sasha (they) ${escapeHtml(xss2)}`);
    expect(html).toContain(`Russian ${escapeHtml(xss3)}`);
    expect(html).toContain(`Risk of arrest upon return ${escapeHtml(xss2)} ${escapeHtml(xss3)}`);
    expect(html).toContain(`Lived in concealment ${escapeHtml(xss1)}`);
    expect(html).toContain(`Witness Maria ${escapeHtml(xss1)}`);
    expect(html).toContain('Conocido por terceros');
    expect(html).toContain(`Cleared phone at border ${escapeHtml(xss1)} ${escapeHtml(xss2)}`);
    expect(html).toContain('Justificación de documentos ausentes');
    expect(html).toContain('Anexo / Приложение #2 (PDF)');
    expect(html).toContain('FOLIARIO · DOSSIER PREPARATORIO');
    expect(html).toContain('Foliario · CONFIDENCIAL');
    expect(html).not.toContain('foliario.org');
    expect(html).not.toContain('solicarta.org');
    expect(html).toContain('<table class="kv-table">');
    expect(html).toContain('page-break-inside:avoid');
    expect(html).toContain('display:table-header-group');
    // Section 5 (auto-check notes) is excluded from exports by default
    expect(html).not.toContain(tEs('case.print.sec5'));
    // Unmarked evidence defaults to Sin indicar / Не отмечено instead of No disponible
    expect(html).toContain('Sin indicar / Не отмечено');

  });
});
