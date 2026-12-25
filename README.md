# SoliCarta

**Clear communication in Spanish emergencies & encrypted local-first asylum case preparation.**

- **ES:** SoliCarta — Comunicación clara en emergencias y trámites *(navegador de protocolos para España y Latinoamérica)*
- **EN:** SoliCarta — Clear communication in emergencies & legal cases
- **FR:** SoliCarta — Communication claire en urgence et dossier d'asile
- **RU:** SoliCarta — Ясная коммуникация в ЧС и подготовка кейса
- **UK:** SoliCarta — Чітка комунікація у НС та підготовка кейсу
- **AR:** SoliCarta — تواصل واضح في الطوارئ وتجهيز ملف اللجوء *(full `dir="rtl"`)*

**Live App:** [solicarta.semyonsychov.workers.dev](https://solicarta.semyonsychov.workers.dev) (`solicarta.org`)  
**Open Impact Dashboard (Zero-PII):** [`/stats`](https://solicarta.semyonsychov.workers.dev/stats)

---

## Why SoliCarta

Asylum seekers, refugees, and vulnerable newcomers in Spain routinely face acute stress when dealing with emergency rooms, police stations, reception shelters, and OAR (*Oficina de Asilo y Refugio*) interviews. Language barriers, panic, or unfamiliarity with Spanish institutional protocols lead to missed triage flags, missing injury reports (*Parte de lesiones*), or unstructured asylum narratives.

SoliCarta works **100% offline** in **6 languages** (`AR`, `EN`, `ES`, `FR`, `RU`, `UK` — covering the overwhelming majority of international protection applicants in Spain, including a dedicated **ES Protocol Navigator** mode for Latin American applicants).

---

## Core Modules

### 1. Emergency Protocol Cards ("Glass Mode")
- **6 deep Spanish protocols + Zero Dead-End Bridge:**
  1. `medical_triage` — Poisoning, vomiting, dehydration, acute chest/abdomen pain, panic crisis (SET triage red flags)
  2. `medical_injury` — Physical assault & clinical injury report (*Parte de lesiones*)
  3. `police_threats` — Threats, harassment, assault & protection/restraining assessment (*Orden de protección*)
  4. `police_hate` — LGTBI hate incidents + direct link to Spain's `028` Arcoíris line
  5. `shelter_conflict` — Night noise, sleep deprivation, intimidation & written incident log
  6. `docs_access` — Urgent healthcare without permanent SIP/DASE card, *Hoja Blanca* verification
  7. **Universal Free Bridge** — 3 taps (*Recipient + Need + Urgency*) for any situation
- **Diplomatic 2-Layer Tone:**
  - *Layer 1 (Officer Card):* calm, factual, objective Spanish protocol without shouting or confrontation.
  - *Layer 2 (Escalation):* hidden behind *"Refused help"* → polite request for written refusal / *Hoja de Reclamaciones* + pinned Spanish hotlines (`112`, `061`, `016`, `028`).
- **Safe Screen Display ("Glass Mode"):** Wake Lock API (screen stays awake), **1.5 s hold-to-exit lock** so officers cannot accidentally swipe into private tabs, smart Spanish TTS (`es-ES`, shown only when an `es-*` voice is available), and one-tap Spanish officer reply buttons translated back to the user's language.
- **Dedicated ES-Navigator Mode:** When the UI language is `ES`, officer cards automatically switch to a neutral Spanish protocol header (no *"does not speak Spanish"* wording), built for Spanish-speaking applicants from Latin America.

### 2. Local-First Encrypted OAR Case Vault (`My Case`)
- **Zero-PII Local Cryptography:** Encrypted exclusively on-device in `IndexedDB` via **Web Crypto API (`AES-256-GCM` + `PBKDF2-SHA256`)** with a non-extractable key and `navigator.storage.persist()`.
- **Instant Quick Hide:** One tap wipes the crypto key from RAM, zeroes salt buffers, and returns to the Emergency tab.
- **4-Step OAR Wizard:** Profile/status (*Hoja Blanca*, *Tarjeta Roja*, NIE) → Geneva Convention grounds (including LGTBI / *grupo social determinado*, CJEU `C-199/12` rights note, *falta de protección estatal*) → Chronological incident timeline with **automatic gap checker** → Evidence inventory.
- **Two-Channel Export:**
  - Encrypted `.solicarta` backup file (portable across devices, unreadable without PIN).
  - Clean bilingual lawyer-ready PDF dossier (`@media print`) structured in Spanish OAR terminology.

### 3. Hardened Zero-PII Telemetry & Open `/stats` Dashboard
- Strictly anonymous event counters (`app_open`, `scenario_start`, `card_shown`, `officer_reply`, `feedback`, `case_export`) — **never** any personal case data, names, IPs, or free text.
- Cloudflare Worker enforces Origin checks (`403`), streaming 8 KB payload cap (`413`), strict field whitelists, atomic `env.DB.batch()` writes, 5-minute Cloudflare Cache API responses on `/api/stats`, and constant-time secret auth on `/api/stats/detail`.

---

## Privacy & Architecture Guarantees

| Property | Guarantee |
|---|---|
| **Offline-first PWA** | Service Worker precaches app shell + all 6 lazy-loaded language chunks |
| **Bundle budget** | Main bundle `< 130 KB` gzip (`es.json` static for instant cards; `ar/en/fr/ru/uk` lazy-loaded) |
| **RTL & Accessibility** | Full `dir="rtl"` for Arabic, logical CSS only, 0 external fonts, 0 system emojis (inline SVG only) |
| **Zero-PII Case Vault** | Case dossier never leaves the browser; encrypted with `AES-256-GCM` |
| **Code hygiene** | Every `.ts`/`.tsx` file in `src/` and `worker/` ≤ 200 lines; 100% 6-language key parity enforced in CI |

---

## Quick Start & Quality Gate

```bash
npm install
npm run dev     # local Vite dev server
npm run check   # TypeScript + Vitest (i18n parity, simulator, crypto, worker) + production build + SW
```

## For NGOs, Lawyers & Clinicians

We welcome clinical and legal review by Spanish reception and asylum organizations (CEAR, Accem, FELGTBI+, Cruz Roja, Médicos del Mundo, independent lawyers, and emergency clinicians):

- **Review Form (ES / EN):** [`docs/NGO_VERIFICATION.md`](docs/NGO_VERIFICATION.md)
- **Cloudflare D1 Analytics Setup:** [`docs/D1_SETUP.md`](docs/D1_SETUP.md)
- **Engineering Standards:** [`docs/AGENTS.md`](docs/AGENTS.md)

> **Disclaimer:** SoliCarta is a communication and fact-structuring tool. It does not provide medical diagnosis or legal advice.

## License

Released under the [MIT License](LICENSE).
