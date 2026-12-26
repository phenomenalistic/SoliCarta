# Foliario (v3.1)

**Private, offline-first asylum & international protection legal dossier builder for Spain and the European Union.**

- **ES:** Foliario — Preparación privada y estructurada del expediente de protección internacional (OAR / Pacto UE 2026)
- **EN:** Foliario — Private offline-first legal dossier builder for international protection
- **FR:** Foliario — Préparation privée et structurée du dossier de protection internationale
- **RU:** Foliario — Приватный офлайн-конструктор юридического досье на международную защиту
- **UK:** Foliario — Приватний офлайн-конструктор юридичного досьє на міжнародний захист
- **AR:** Foliario — منشئ ملف الحماية الدولية الخاص دون اتصال بالإنترنت *(full `dir="rtl"`)*

**Live App:** [solicarta.semyonsychov.workers.dev](https://solicarta.semyonsychov.workers.dev) (`foliario.org`, legacy `solicarta.org`)  
**Open Impact Dashboard (Zero-PII):** [`/stats`](https://solicarta.semyonsychov.workers.dev/stats)  
**NGO Legal & Security Audit Guide:** [`docs/NGO_VERIFICATION.md`](docs/NGO_VERIFICATION.md)

---

## What Is Foliario v3.1

Foliario is a free, open-source (**MIT**) Progressive Web App designed for asylum seekers, refugees, and legal aid teams in Spain and the EU. It guides applicants step by step to structure their personal facts, chronology, procedural safeguards, and supporting evidence into a clean bilingual legal dossier — entirely offline on their own device.

Built on the **Flat Monolithic Swiss Folio** design system (`FOLIARIO FOLIO SYSTEM v3.1`), Foliario operates in **6 languages** (`AR` with full `dir="rtl"`, `EN`, `ES`, `FR`, `RU`, `UK`) with zero ads, zero tracking cookies, zero external fonts, and zero server-side storage of personal case data.

---

## Legal Standard (2026)

The 5-step wizard is structured around current Spanish OAR (*Oficina de Asilo y Refugio*) interview practice and European asylum law:

- **EU Pact on Migration and Asylum (2026):**
  - `Reg. (UE) 2024/1347` — Qualification Regulation (refugee status, subsidiary protection, agents of persecution, state protection, internal flight alternative).
  - `Reg. (UE) 2024/1348` — Asylum Procedure Regulation (procedural safeguards, interpreter and interviewer gender preferences, vulnerability and special reception needs).
  - `Reg. (UE) 2024/1351` — Asylum and Migration Management Regulation (Dublin family links, prior visas, and transit history).
- **EUAA Operational Guidance:**
  - *Practical Guide on Evidence and Risk Assessment* (chronological coherence and documentary gap review).
  - *SOGIESC Examination Procedure (2024)* (dedicated non-intrusive track for LGTBI+ / SOGIESC claims).
- **CJEU Case Law Safeguards:**
  - `C-199/12 (X, Y, Z)` — clear legal rights note confirming applicants cannot be expected to conceal their identity or sexual orientation.
  - `C-148/13 (A, B, C)` — explicit stop-warning prohibiting intimate or sexually explicit photos or videos as evidence.

---

## 5-Step Case Builder

1. **Profile, Route & Procedural Safeguards** — Administrative status (*Hoja Blanca*, *Tarjeta Roja*, NIE), country of origin, transit route, family ties (`Reg. (UE) 2024/1351`), vulnerability indicators, and interview safeguards (`Reg. (UE) 2024/1348`).
2. **Protection Grounds & Risk Assessment** — 1951 Geneva Convention grounds and subsidiary protection (`Reg. (UE) 2024/1347`), agents of persecution, lack of state protection, internal flight alternative, and dedicated SOGIESC / LGTBI+ section.
3. **Chronological Incident Timeline** — Structured episodes with automatic chronological sorting and a real-time **Gap Checker** highlighting missing dates, causal links, or procedural items before the legal consultation.
4. **Evidence Inventory & Encrypted Media Vault** — Structured document checklist plus local encrypted attachments (JPEG photos with automatic Canvas EXIF/GPS metadata stripping, and PDF documents) with an explicit CJEU `C-148/13` stop-warning against intimate media.
5. **Readiness Audit & Three-Channel Export:**
   - **Bilingual A4 PDF Dossier (`@media print`):** Print-ready legal folio pairing Spanish OAR headings with the applicant's working language, including the photo annex and PDF index.
   - **Standalone Offline HTML Dossier (`.html`):** Self-contained lawyer file with embedded photos, direct PDF annex downloads, print button, and strict XSS escaping.
   - **Unified Encrypted Backup v2 (`.foliario`, backward-compatible with `.solicarta`):** Single portable encrypted archive containing both the structured case and all attachments, unreadable without the user's PIN.

---

## Privacy, Security & Zero-PII Architecture

- **On-Device Cryptography:** All case data and attachments are encrypted strictly inside the browser using the **Web Crypto API (`AES-256-GCM` + `PBKDF2-SHA256`, 210,000 iterations)** with a non-extractable key in memory.
- **Local Storage (`IndexedDB` v2):** Stored exclusively in two local object stores (`vault` + `attachments`) with `navigator.storage.persist()` and a coalesced 400 ms debounced auto-save queue.
- **EXIF & GPS Stripping:** Uploaded photos are re-encoded locally through HTML5 Canvas so camera metadata and GPS coordinates are removed before encryption.
- **Instant Quick Hide:** One tap locks the vault, clears cryptographic keys and salt buffers from RAM, revokes all temporary `ObjectURL`s, and returns immediately to the lock screen.
- **Open Zero-PII Telemetry (`/stats`):** Only 5 anonymous product-level events are permitted (`app_open`, `case_start`, `step_view`, `case_export`, `feedback`) — never case text, names, IPs, or free-form strings. The Cloudflare Worker enforces Origin checks (`403`), a streaming 8 KB payload cap (`413`), strict enum whitelists, atomic `env.DB.batch()` writes, 5-minute edge caching on `/api/stats`, and constant-time secret auth on `/api/stats/detail`.

| Property | Guarantee |
|---|---|
| **Offline-first PWA** | Service Worker precaches app shell and all 6 lazy-loaded language chunks |
| **Bundle budget** | Main bundle `< 130 KB` gzip (`es.json` static for instant bilingual export; `ar/en/fr/ru/uk` lazy-loaded) |
| **RTL & Accessibility** | Full `dir="rtl"` for Arabic, 100% logical CSS, 0 external fonts, 0 emojis (inline SVG only) |
| **Zero-PII Vault** | Case dossier and attachments never leave the device; encrypted with `AES-256-GCM` |
| **Code hygiene** | Every `.ts`/`.tsx` file in `src/` and `worker/` ≤ 200 lines; 100% 6-language key parity enforced in CI |

---

## Quick Start & Quality Gate

```bash
npm install
npm run dev     # local Vite dev server
npm run check   # TypeScript + Vitest (i18n parity, crypto, attachments, HTML export, worker) + production build + SW
```

---

## For NGOs & Asylum Legal Teams

Foliario is built for independent review and field adoption by asylum NGOs and legal clinics in Spain and the EU (including **Kifkif, FELGTBI+, CEAR, Accem, Rescate**, and independent OAR lawyers):

- **NGO Verification & Zero-PII Audit Guide (EN / ES):** [`docs/NGO_VERIFICATION.md`](docs/NGO_VERIFICATION.md)
- **Cloudflare D1 Telemetry Setup:** [`docs/D1_SETUP.md`](docs/D1_SETUP.md)
- **Engineering Standards:** [`docs/AGENTS.md`](docs/AGENTS.md)
- **Project Contact:** [semyonsychov@gmail.com](mailto:semyonsychov@gmail.com?subject=Foliario%20NGO%20Review)

> **Legal Disclaimer:** Foliario is a private fact-structuring and documentation tool. It does not provide legal advice or replace representation by a qualified asylum lawyer or accredited NGO legal team.

## License

Released under the [MIT License](LICENSE).
