# STATUS — Текущее состояние SoliCarta

- **Дата обновления:** 2026-12-26
- **Live URL:** `https://solicarta.semyonsychov.workers.dev` (дашборд НКО: `/stats`)
- **GitHub:** `https://github.com/phenomenalistic/SoliCarta` (public, branch `main`, лицензия `MIT`)
- **Текущий этап:** **v3.0 — Этап 1 (Спринт 9: Хирургическая очистка от ЧС-модуля и фокус на Конструкторе кейса на убежище)** — собрано, ОТК пройден, выкачено в `main`.
- **Статус релиза:** Релизы **v1.0** (Спринты 1–5) и **v2.0** (Спринты 6–8) завершены; открыт цикл **v3.0** (Спринт 9 завершён).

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
  - **Удалён ЧС-модуль и его артефакты:** полностью удалены `src/modules/emergency/`, `content/scenarios/`, `content/bridge.json`, `content/officer_replies.json`, `src/engine/composer.ts`, `src/engine/search.ts`, `src/pwa/tts.ts`, `src/pwa/wakeLock.ts`, `src/ui/HoldToExitButton.tsx`, `src/styles/glass.css`, `tests/search.test.ts`, `tests/simulator.test.ts`.
  - **Очистка ядра и навигации:**
    - `src/App.tsx` открывает сразу `CaseBuilder` (без вкладок и режима «Стекло»), шапка (`brand-bar`, `lang-switch`) сохранена без редизайна; под `<main>` добавлен компактный `<footer className="app-footer no-print">` с `OfflineBadge`, кнопкой «О проекте и контакты» и кнопкой `/stats`.
    - `src/engine/schema.ts` упрощён до `export type Lang`, `src/engine/content.ts` — чистый движок 6 словарей (`es.json` статичен, 5 остальных — lazy-load).
    - Очищены `src/ui/Icons.tsx`, `src/main.tsx`, `src/styles/app.css` (100% логический CSS, без правок `tokens.css` и `case.css`).
    - Все существующие зашифрованные сейфы и бэкапы `.solicarta` v1/v2 работают без изменений; `card.disclaimer` перенесён в `case.print.disclaimer` во всех 6 языках и экспортёрах (`CasePrintSheet.tsx`, `htmlExport.ts`).
  - **Чистка 6 словарей и метаданных:** удалены все ЧС-ключи и осиротевшие ключи навигации, обновлены формулировки под подготовку кейса (`brand.tagline`, `about.missionBody`, `about.contactHint`, `stats.*`, `index.html`, `public/manifest.webmanifest`, `package.json`). Итого: **320 ключей** со 100% паритетом в `ar, en, es, fr, ru, uk`.
  - **Телеметрия D1 и дашборд `/stats` (без изменения схемы таблицы D1):**
    - Whitelist в `worker/validate.ts`, `worker/types.ts` и `src/telemetry/beacon.ts` переключён на строго анонимную воронку кейса (`module: 'case'`): `app_open`, `case_start` (`new` | `restore`), `step_view` (`step_1`..`step_4` с защитой от спама через `useRef<Set>`), `case_export` (`pdf` | `html` | `backup`), `feedback` (`yes` | `partial` | `no`); `scenario_id` всегда очищается в `''`.
    - Обновлены `worker/stats.ts`, `worker/statsDetail.ts` и UI `/stats` (`KPI`, воронка кейса, разбивки по шагам, форматам экспорта, языкам, дням и детальная панель `totals`, `exports_by_format`, `steps`, `versions`) с сохранением 5-мин Edge Cache API, `DB.batch()`, `STATS_SECRET` и `no_db_bound`.
  - **ОТК:** `npm run check` зелёный — **36/36** автотестов в 5 файлах, основной JS-бандл **90.02 КБ gzip** (JS+CSS **94.84 КБ gzip**), SW кэширует **17 ассетов**, все `.ts`/`.tsx` файлы в `src/` и `worker/` строго ≤ 200 строк (максимум 196), 0 эмодзи, 100% логический CSS, анти-жаргон пройден.
