# STATUS — Текущее состояние SoliCarta

- **Дата обновления:** 2026-12-26
- **Live URL:** `https://solicarta.semyonsychov.workers.dev` (дашборд НКО: `/stats`)
- **GitHub:** `https://github.com/phenomenalistic/SoliCarta` (public, branch `main`, лицензия `MIT`)
- **Текущий этап:** **v3.0 — Визуальный релиз, Часть 1 (Спринт 11A: SOLICARTA FOLIO SYSTEM v3.0 — Оболочка, Экран 0 и 5-шаговый конструктор)** — собрано, ОТК пройден, выкачено в `main`.
- **Статус релиза:** Релизы **v1.0** (Спринты 1–5) и **v2.0** (Спринты 6–8) завершены; цикл **v3.0** (Спринты 9, 10, 11A завершены; далее 11B — AboutModal, /stats и Print/HTML).

## Прогресс по спринтам
- [x] Фаза 0: Репозиторий, CI, Cloudflare Workers Static Assets, PWA-каркас, `npm run check`
- [x] **Спринт 1:** Дизайн-система + Броня PWA *(ЗАВЕРШЁН)*
- [x] **Спринт 2:** Протоколы v1 *(ЗАВЕРШЁН; удалены в v3.0 при перефокусировке)*
- [x] **Спринт 3:** Крипто-сейф «Мой кейс OAR» *(ЗАВЕРШЁН)*
- [x] **Спринт 4:** Неубиваемая аналитика D1 + Дашборд `/stats` для НКО *(ЗАВЕРШЁН, D1 `DB` привязана)*
- [x] **Спринт 5:** Масштаб ×10 (ES, UK, AR-RTL, FR + пакет НКО) *(ЗАВЕРШЁН)*
- [x] **Спринт 6 (v2.0):** Человеческий язык + Контакты автора + Фикс maskable-иконки *(ЗАВЕРШЁН)*
- [x] **Спринт 7 (v2.0):** Расширение контента на 6 языках *(ЗАВЕРШЁН; ЧС-часть снята в v3.0)*
- [x] **Спринт 8 (v2.0 — финал):** Зашифрованные фото и PDF-вложения + двуязычный PDF с приложениями + автономное HTML-досье для адвоката + единый зашифрованный бэкап v2 *(ЗАВЕРШЁН)*
- [x] **Спринт 9 (v3.0 — Этап 1):** Хирургическая очистка SoliCarta от ЧС-модуля и перевод на фокус «только Конструктор кейса» *(ЗАВЕРШЁН)*
  - Полностью удалены артефакты ЧС-модуля; ядро перефокусировано на зашифрованный конструктор кейса; телеметрия D1 переключена на воронку кейса.
- [x] **Спринт 10 (v3.0 — Этап 2):** Полный юридический движок кейса (OAR / Пакт ЕС 2026 / SOGIESC) *(ЗАВЕРШЁН)*
  - **Расширение Zod-схемы со 100% обратной совместимостью (`schemaConstants.ts`, `schema.ts`):**
    - `version` оставлен `z.literal(1).default(1)`, каждое новое поле снабжено `.default(...)` — старые сейфы и `.solicarta` бэкапы v1/v2 открываются без ошибок.
    - Профиль расширен полями `chosenNameOrPronouns`, `notificationAddress`, `familySummary`, `travelRoute`, `schengenVisaCountry`, `delayReason`, `interviewLang`, `interviewerGenderPref`.
    - Основания дополнены `'race'` (все 5 оснований Женевской конвенции + доп. защита) и полями `surPlaceDetails`, `returnFearDetails`, `sogiescTrajectory`, `delayedDisclosureReason`.
    - Хронология дополнена `sourceType` (`firsthand` | `secondhand`) и `witnesses`; чек-лист доказательств расширен 11-м пунктом `cita_attempts`, добавлено поле `missingEvidenceReason` (*beneficio de la duda*).
  - **5-шаговый мастер кейса:**
    - Шаг 1 (`StepProfile.tsx` + `ProfileRouteSafeguards.tsx`): личность/уведомления, маршрут/сроки, гарантии интервью и уязвимости.
    - Шаг 2 (`StepGrounds.tsx` + `SogiescSection.tsx`): адаптивный нестереотипный блок SOGIESC (для `psg_lgtbi` / `psg_gender`), *sur place* и главный вопрос о личном риске при возвращении.
    - Шаг 3 (`StepIncidents.tsx` + `IncidentForm.tsx` + `IncidentCardList.tsx`): источник сведений (лично / со слов других), свидетели и спокойная памятка о примерных датах.
    - Шаг 4 (`StepEvidence.tsx` + `AttachmentsSection.tsx` + `AttachmentItemCard.tsx`): 11 пунктов доказательств, пояснение отсутствующих документов, обязательный стоп-варнинг о запрете интимных материалов (Суд ЕС *A, B, C*) и фальшивых документов, сквозная нумерация вложений `#1, #2…`.
    - Шаг 5 (`StepReviewExport.tsx` + `CaseExportCard.tsx` + `CaseFeedbackCard.tsx`): полноразмерная автопроверка с переходом на нужный шаг, экспорт PDF/HTML/бэкапа и анонимный одноразовый виджет оценки полезности для D1.
  - **Автопроверка пробелов (`gapChecker.ts` + `gapRules.ts`):** добавлены 5 юридически критичных правил (`missing_return_fear`, `late_filing_unexplained` с детерминированным `nowMs`, `dublin_visa_notice`, `missing_notification_address`, `missing_evidence_unexplained`).
  - **Двуязычный PDF и автономный HTML для адвоката (`CasePrintSections.tsx`, `CasePrintSheet.tsx`, `CasePrintAnnex.tsx`, `htmlExportSections.ts`, `htmlExport.ts`, `htmlExportParts.ts`):**
    - Выделенный блок «Garantías para la entrevista y vulnerabilidades» в начале Раздела 1, все новые поля профиля, SOGIESC, *sur place*, риск при возвращении, источник факта и свидетели в эпизодах, `cita_attempts` и *beneficio de la duda* в Разделе 4, единая сквозная нумерация `Anexo #1, #2…`, 100% XSS-экранирование.
  - **Телеметрия (`step_5`) и 6 языков:** добавлена поддержка `step_5` в `beacon.ts`, `worker/validate.ts`, `worker/stats.ts`, `src/modules/stats/types.ts`; обновлены все 6 словарей (`ar, en, es, fr, ru, uk`) — **388 ключей** со 100% паритетом, 0 эмодзи, 0 технарского жаргона вне `about.tech.*`.
  - **ОТК:** `npm run check` зелёный — **38/38** автотестов в 5 файлах, основной JS-бандл **95.15 КБ gzip** (JS+CSS **100.41 КБ gzip**), SW кэширует **17 ассетов**, все `.ts`/`.tsx` файлы в `src/` и `worker/` строго ≤ 200 строк (максимум **191**), 100% логический CSS.
