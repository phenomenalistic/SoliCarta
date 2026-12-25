# NGO Clinical & Legal Verification Form / Ficha de Revisión ONG

**App:** SoliCarta (`solicarta.org` · `solicarta.semyonsychov.workers.dev`)  
**Purpose / Objetivo:** Fast 5–10 minute accuracy audit by NGO asylum lawyers, social workers, and emergency medical staff in Spain before field pilots (CEAR, Accem, FELGTBI+, Cruz Roja, Médicos del Mundo, etc.).  
**Disclaimer:** SoliCarta is strictly a communication and fact-structuring aid — not medical diagnosis or legal advice.

---

## 1. Reviewer Info / Datos de revisión *(optional / opcional)*

- **Organization / Organización:** ___________________________
- **Role / Perfil:** `[ ] Abogado/a de asilo (OAR)` · `[ ] Médico/a o Enfermería (Urgencias)` · `[ ] Trabajo social / Acogida` · `[ ] Mediador/a lingüístico/a`
- **Date / Fecha:** `2026-__-__`
- **Languages reviewed / Idiomas revisados:** `[ ] ES` `[ ] EN` `[ ] FR` `[ ] UK` `[ ] AR (RTL)` `[ ] RU`

---

## 2. Clinical & Triage Checklist / Revisión Sanitaria

Source texts: `content/i18n/es.json` (`medTriage.*`, `medInjury.*`, `docs.card.noSip.*`) & `content/scenarios/medical_*.json`.

| # | Check / Punto a validar | OK | Needs edit | Notes / Sugerencia |
|---|---|---|---|---|
| M1 | **Triaje SET (`medical_triage`):** ¿Los síntomas clave (deshidratación, dolor torácico/disnea, síncope, crisis de pánico, autolesión) son claros y clínicamente precisos en español? | `[ ]` | `[ ]` | |
| M2 | **Parte de lesiones (`medical_injury`):** ¿La solicitud de exploración y *Parte de lesiones* respeta el protocolo habitual de Urgencias sin tono confrontativo? | `[ ]` | `[ ]` | |
| M3 | **Acceso sin SIP/DASE (`docs_access`):** ¿Es correcto y diplomático el encuadre de urgencias sin tarjeta sanitaria definitiva? | `[ ]` | `[ ]` | |
| M4 | **Modo «Стекло / Glass»:** ¿La tarjeta se lee en < 10 segundos en pantalla de móvil? | `[ ]` | `[ ]` | |

---

## 3. Legal, Police & OAR Checklist / Revisión Jurídica y Policial

Source texts: `content/i18n/es.json` (`polThreats.*`, `polHate.*`, `shelter.*`, `glass.escalation*`, `case.*`).

| # | Check / Punto a validar | OK | Needs edit | Notes / Sugerencia |
|---|---|---|---|---|
| L1 | **Tono policial (`police_threats`, `police_hate`):** ¿El texto facilita la toma de denuncia, medidas de protección (*Orden de alejamiento*) y constancia de indicios de LGTBIfobia + línea `028`? | `[ ]` | `[ ]` | |
| L2 | **Capa 2 — Escalación:** ¿Es adecuada y respetuosa la solicitud de constancia escrita / *Hoja de Reclamaciones* ante una negativa? | `[ ]` | `[ ]` | |
| L3 | **Modo ES (Latinoamérica):** En idioma `ES`, ¿la ficha muestra un encabezado neutro de protocolo (sin decir «no domina el español»)? | `[ ]` | `[ ]` | |
| L4 | **Asistente OAR (`Mi Caso`) y PDF:** ¿La estructura (Convención de Ginebra, *falta de protección estatal*, huida interna, cronología, pruebas, nota TJUE `C-199/12`) ahorra tiempo real al equipo jurídico? | `[ ]` | `[ ]` | |
| L5 | **Privacidad Zero-PII:** ¿Queda claro para la persona usuaria que el expediente OAR se cifra localmente (`AES-256-GCM`) y nunca se envía a servidores? | `[ ]` | `[ ]` | |

---

## 4. Language & RTL Check / Revisión Lingüística (`UK`, `AR`, `FR`, `RU`, `EN`, `ES`)

- `[ ]` **AR (`dir="rtl"`):** Layout flows right-to-left cleanly; Spanish officer cards remain readable left-to-right (`dir="ltr"`).
- `[ ]` **Terminology:** Legal/medical terms in `content/i18n/<lang>.json` are clear, respectful, and culturally appropriate.
- `[ ]` **Offline test:** Switching languages and opening cards works in Airplane Mode after initial load.

---

## 5. Proposed Text Changes / Cambios propuestos

List exact dictionary key (from `content/i18n/*.json`) or screen name + suggested wording:

| Severity (`Blocker` / `Improvement`) | Key or Screen / Clave o pantalla | Suggested wording / Redacción propuesta |
|---|---|---|
| | | |
| | | |

## 6. Sign-off / Conclusión

- `[ ]` **Approved for pilot / Apto para piloto**
- `[ ]` **Approved with minor wording tweaks / Apto con ajustes menores**
- `[ ]` **Requires changes before pilot / Requiere cambios previos**

**How to send feedback:** Open a GitHub Issue/PR in `phenomenalistic/SoliCarta` with this filled sheet, or send directly to the project coordinator.
