# Foliario v3.1 — NGO Legal, Security & Zero-PII Verification Guide

**Product:** Foliario v3.1 (`Flat Monolithic Swiss Folio`, 6 languages including full `ar` RTL)  
**Live App:** [solicarta.semyonsychov.workers.dev](https://solicarta.semyonsychov.workers.dev) (`foliario.org`, legacy `solicarta.org`)  
**Open Impact Dashboard (Zero-PII):** [`/stats`](https://solicarta.semyonsychov.workers.dev/stats)  
**Source Code (MIT):** [github.com/phenomenalistic/Foliario](https://github.com/phenomenalistic/Foliario)  
**Author Contact:** [semyonsychov@gmail.com](mailto:semyonsychov@gmail.com?subject=Foliario%20NGO%20Verification)

> **Purpose:** This document enables asylum lawyers, coordinators, and IT/security reviewers at NGOs (**Kifkif, FELGTBI+, CEAR, Accem, Rescate**, and independent legal practices) to verify Foliario v3.1's legal alignment, cryptography, and Zero-PII guarantees in under 10 minutes.  
> **Disclaimer:** Foliario is a fact-structuring and preparatory documentation tool; it does not provide legal advice or replace a qualified lawyer.

---

## 1. Legal Standard & OAR / EU Pact 2026 Alignment

Foliario v3.1 is exclusively focused on preparing structured international protection dossiers through a 5-step wizard aligned with:

- **EU Pact on Migration and Asylum (2026):**
  - `Reg. (UE) 2024/1347` (Qualification Regulation): Geneva Convention grounds, subsidiary protection, agents of persecution, absence of state protection, and internal flight alternative.
  - `Reg. (UE) 2024/1348` (Asylum Procedure Regulation): procedural safeguards, interpreter language, interviewer/interpreter gender preference, vulnerability and special reception guarantees.
  - `Reg. (UE) 2024/1351` (Asylum and Migration Management / Dublin): family links in Member States, prior visas, and transit history.
- **Spanish OAR (*Oficina de Asilo y Refugio*) practice:** Structured Spanish headings paired with the applicant's native language (`AR`, `EN`, `ES`, `FR`, `RU`, `UK`).
- **EUAA Guidance:** *Evidence & Risk Assessment* and *SOGIESC Examination Procedure (2024)*.
- **CJEU Case Law:**
  - `C-199/12 (X, Y, Z)`: explicit rights note that applicants cannot be required to conceal their identity or sexual orientation.
  - `C-148/13 (A, B, C)`: explicit stop-warning on Step 4 prohibiting intimate or sexually explicit photos/videos.

### Legal Review Checklist (Asylum Lawyers)

| # | Area | Verification Question | Status |
|---|---|---|---|
| L1 | **Step 1 — Profile & Safeguards** | Are administrative status (*Hoja Blanca*, *Tarjeta Roja*, NIE), Dublin links (`2024/1351`), and special procedural safeguards (`2024/1348`) accurately phrased in Spanish? | `[ ] OK` / `[ ] Edit` |
| L2 | **Step 2 — Protection Grounds** | Do Geneva grounds, subsidiary protection (`2024/1347`), state protection, internal flight, and the SOGIESC track (`EUAA 2024`, `C-199/12`) reflect current OAR interviews? | `[ ] OK` / `[ ] Edit` |
| L3 | **Step 3 — Timeline & Gap Checker** | Does chronological sorting + non-punitive gap analysis help applicants arrive prepared for legal intake? | `[ ] OK` / `[ ] Edit` |
| L4 | **Step 4 — Evidence & `C-148/13`** | Is the stop-warning banning intimate media clear, visible, and respectful across all 6 languages? | `[ ] OK` / `[ ] Edit` |
| L5 | **Step 5 — Bilingual A4 PDF & HTML** | Are the exported A4 PDF and standalone HTML lawyer dossier clean, readable, and immediately usable by legal teams? | `[ ] OK` / `[ ] Edit` |
| L6 | **6 Languages & `ar` RTL** | Are legal terms clear in `ES`, `EN`, `FR`, `RU`, `UK`, and `AR` (with full `dir="rtl"` layout)? | `[ ] OK` / `[ ] Edit` |

---

## 2. Security, Cryptography & Local-First Privacy Architecture

All personal case information and attached documents remain strictly on the user's device:

| Control | Implementation in Foliario v3.1 | Source Reference |
|---|---|---|
| **Encryption** | Web Crypto API `AES-256-GCM` with `PBKDF2-SHA256` (**210,000 iterations**), random per-vault salt and per-write IV, non-extractable `CryptoKey` in RAM. | `src/modules/case-builder/crypto.ts` |
| **Local Persistence** | `IndexedDB` v2 (`solicarta_vault_db`) with two object stores: `vault` (encrypted case envelope) and `attachments` (encrypted binary blobs), plus `navigator.storage.persist()`. | `src/modules/case-builder/storage.ts`, `attachmentStorage.ts` |
| **EXIF / GPS Removal** | Every attached image is decoded and re-encoded via HTML5 Canvas (`image/jpeg`) before encryption, automatically stripping EXIF camera metadata and GPS coordinates. | `src/modules/case-builder/media.ts` |
| **Instant Quick Hide** | One tap flushes any pending encrypted snapshot safely, zeroes salt references, clears the in-memory key and plaintext state, revokes all active `ObjectURL`s, and locks the screen. | `src/modules/case-builder/useVaultController.ts`, `vaultSaveQueue.ts` |
| **Unified Backup v2** | Single `.foliario` encrypted backup (backward-compatible with `.solicarta` v1/v2) bundling case ciphertext and encrypted attachments for secure device transfer; unreadable without the user's PIN. | `src/modules/case-builder/vaultActions.ts` |
| **Bilingual PDF & HTML** | Generated 100% locally in the browser; standalone `.html` dossier embeds attachments directly with strict XSS escaping (`escapeHtml`) and zero external network requests. | `src/modules/case-builder/htmlExport.ts`, `htmlExportParts.ts` |

---

## 3. Open Zero-PII Telemetry (`/stats`) & 2-Minute Network Audit

Foliario publishes an open aggregated usage dashboard at `/stats` powered by Cloudflare D1. The backend (`worker/validate.ts`, `worker/security.ts`) enforces strict server-side whitelisting and **rejects or drops** any unapproved event or field.

### Exact Whitelist of the 5 Allowed Events

| Event | Allowed Extra Fields | What Is Never Collected |
|---|---|---|
| `app_open` | `lang`, `app_version`, `ts` | Names, NIE, passport numbers, emails, phone numbers |
| `case_start` | `outcome`: `new` \| `restore` | Narrative text, dates, locations, or persecution grounds |
| `step_view` | `step_id`: `step_1` .. `step_5` | Incident details, attachment filenames, captions, or bytes |
| `case_export` | `outcome`: `pdf` \| `html` \| `backup` | IP addresses, user IDs, cookies, or third-party trackers |
| `feedback` | `outcome`: `yes` \| `partial` \| `no` | Free-text feedback or device fingerprints |

Worker protections: strict Origin allowlist (`403`), streaming 8 KB body cap (`413`), atomic `env.DB.batch()` writes, 5-minute edge caching on `/api/stats`, and constant-time secret auth on `/api/stats/detail`.

### 2-Minute DevTools Verification Guide (for NGO Lawyers & IT Staff)

Anyone can verify Zero-PII guarantees directly in Chrome, Edge, or Firefox without reading code:

1. **Open DevTools (`F12`) -> `Network` tab** and check **Preserve log**.
2. Open [solicarta.semyonsychov.workers.dev](https://solicarta.semyonsychov.workers.dev), create a test PIN, and type a distinctive marker string (e.g., `AUDIT-SECRET-12345`) into Steps 1–3, attach a sample photo, and generate the HTML dossier.
3. **Inspect all requests in `Network`:**
   - Filter by `Fetch/XHR`. The only outbound endpoint is `POST /api/event`.
   - Click any `/api/event` request -> `Payload`. Confirm it contains **only** anonymous enum events from the 5-event table above — search the Network panel for `AUDIT-SECRET-12345` and confirm **0 matches**.
   - Confirm **0 third-party domains** (no Google Analytics, no Meta Pixel, no external font CDNs).
4. **Verify Offline Operation:** Switch DevTools Network throttling to **Offline** (or enable Airplane Mode). Confirm all 5 steps, language switching (`ES`/`EN`/`FR`/`RU`/`UK`/`AR`), gap checker, and PDF/HTML export continue working with zero network calls.
5. **Verify Encryption at Rest:** Open DevTools -> `Application` -> `IndexedDB` -> `solicarta_vault_db` -> `vault` and `attachments`. Confirm stored records contain only random `salt`, `iv`, and base64/binary `ciphertext` — `AUDIT-SECRET-12345` never appears in plaintext.

---

## 4. Resumen y Ficha de Revisión para ONG en España (ES)

**Para equipos jurídicos de Kifkif, FELGTBI+, CEAR, Accem, Rescate y abogacía independiente de asilo:**

- **¿Qué es Foliario v3.1?** Es una herramienta web gratuita, de código abierto (**MIT**) y 100 % offline para que las personas solicitantes de protección internacional preparen su relato, cronología, garantías procedimentales y documentación antes de la cita jurídica o la entrevista en la **OAR**. Funciona en **6 idiomas** (`ES`, `EN`, `FR`, `RU`, `UK`, `AR` con RTL completo).
- **Marco jurídico actualizado (2026):** Asistente en 5 pasos alineado con el Pacto Europeo de Migración y Asilo (`Reg. (UE) 2024/1347`, `2024/1348`, `2024/1351`), guías de la **EUAA** (*Evidence & Risk Assessment*, *SOGIESC 2024*) y jurisprudencia del **TJUE** (`C-199/12 X, Y, Z`; `C-148/13 A, B, C` con aviso explícito que prohíbe aportar fotos o vídeos íntimos).
- **Privacidad verificable (Zero-PII):** Todo el expediente y las fotos/PDF adjuntos se cifran localmente en el dispositivo (`AES-256-GCM` + `PBKDF2-SHA256`, 210 000 iteraciones) en `IndexedDB` v2. Las fotos eliminan automáticamente metadatos EXIF/GPS mediante Canvas. Un toque en *Ocultar* borra las claves de la RAM y bloquea el acceso al instante.
- **Entregables listos para el equipo jurídico:**
  - **PDF bilingüe A4** (términos oficiales OAR en español + idioma de la persona solicitante) con anexos fotográficos e índice de PDFs.
  - **Dossier HTML autónomo** para abrir en cualquier ordenador sin conexión, con protección XSS y descarga directa de anexos.
  - **Copia cifrada v2 (`.foliario`, compatible con `.solicarta` v1/v2)** para trasladar el caso entre dispositivos sin perder el cifrado.
- **Métricas abiertas sin datos personales (`/stats`):** Solo se registran 5 eventos anónimos agregados (`app_open`, `case_start`, `step_view`, `case_export`, `feedback`), verificables en 2 minutos desde la pestaña *Network* de DevTools (ver Sección 3).

### Conclusión de Revisión / Reviewer Sign-Off *(optional / opcional)*

- **Organization / Organización:** ___________________________
- **Role / Perfil:** `[ ] Abogacía de asilo (OAR)` · `[ ] Coordinación jurídica ONG` · `[ ] Seguridad / TI` · `[ ] Mediación lingüística`
- **Date / Fecha:** `2026-__-__`
- **Result / Resultado:**
  - `[ ]` Approved for NGO pilot / Apto para piloto con personas usuarias
  - `[ ]` Approved with minor wording suggestions / Apto con ajustes menores de redacción
  - `[ ]` Requires legal or technical changes / Requiere cambios previos

**How to send feedback / Cómo enviar comentarios:**
- Email directly: **[semyonsychov@gmail.com](mailto:semyonsychov@gmail.com?subject=Foliario%20NGO%20Verification)**
- Or open an issue / pull request: **[github.com/phenomenalistic/Foliario](https://github.com/phenomenalistic/Foliario)**
