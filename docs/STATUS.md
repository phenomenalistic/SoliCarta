# STATUS — Текущее состояние Foliario (ранее SoliCarta)

- **Дата обновления:** 2026-12-26
- **Live URL:** `https://solicarta.semyonsychov.workers.dev` (`foliario.org`, дашборд НКО: `/stats`)
- **GitHub:** `https://github.com/phenomenalistic/SoliCarta` (public, branch `main`, лицензия `MIT`)
- **Текущий этап:** **Релиз Foliario v3.1 ЗАВЕРШЁН** (Спринт 13 — ребрендинг SoliCarta → Foliario, эталонные SVG/PNG иконки, 100% обратная совместимость со старыми сейфами `solicarta_vault_db` и `.solicarta` v1/v2).
- **Статус релиза:** Релизы **v1.0** (Спринты 1–5), **v2.0** (Спринты 6–8) и **v3.0** (Спринты 9–11B: `SOLICARTA FOLIO SYSTEM v3.0`, юридический движок OAR/Пакт ЕС 2026/SOGIESC, debounced-автосохранение без лагов) полностью завершены.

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
- [x] **Спринт 10 (v3.0 — Этап 2):** Полный юридический движок кейса (OAR / Пакт ЕС 2026 / SOGIESC) *(ЗАВЕРШЁН)*
- [x] **Спринт 11A (v3.0 — Визуальный релиз, Часть 1):** Внедрение `SOLICARTA FOLIO SYSTEM v3.0` на оболочку, Экран 0 и 5-шаговый конструктор *(ЗАВЕРШЁН)*
- [x] **Спринт 11B (v3.0 — Финал):** Хотфикс производительности ввода + Выравнивание UI-Kit + Folio для A4 PDF/HTML, `/stats` и `AboutModal` *(ЗАВЕРШЁН)*
  - **Производительность (0 лага при наборе текста):**
    - Вынесена очередь `DebouncedSaveQueue` (`vaultSaveQueue.ts`, 400ms coalesced debounce): серия быстрых нажатий схлопывается ровно в 1 шифрование AES-GCM и 1 запись в IndexedDB; `envelopeRef` обновляется без лишнего `setEnvelope`.
    - Автоматический `flushSave()` при `visibilitychange` (`hidden`), `pagehide`, переходе по шагам (`goStep`), операциях со вложениями и перед экспортом; при `quickHide()` несохранённый снимок с копией соли дописывается в фоне, а UI и RAM очищаются мгновенно.
    - В `CaseBuilder.tsx` добавлен `useDeferredValue` для `analyzeCaseGaps()`, а `CasePrintSheet` обёрнут в `React.memo` и монтируется только на Шаге 5 или по `beforeprint`.
  - **Выравнивание под эталон `SOLICARTA FOLIO SYSTEM v3`:**
    - Убраны все толстые левые акцентные полосы (`border-inline-start: 2/3/4px`); все баннеры, памятки, SOGIESC, охровые блоки и опасная зона переведены на цельные плоские блоки с ровной `1px` рамкой; стоп-варнинг Шага 4 — сплошной терракотовый блок `#9B2C1D` с белым текстом и иконкой щита.
    - Мульти-чипы Шагов 1–2 переведены в компактный вид с мягким шалфеем (`#EAF2EE` / `#1F5E48`) в активном состоянии.
    - В открытом конструкторе скрыта верхняя бренд-шапка; в 1-строчный sticky-бар перенесён селектор `<LangMenu />` и короткий статус `● Сохранено` (`case.savedShort`).
    - Убраны разделители-точки `·` из футера, перестроены карточки пробелов на всю ширину для 390px, укорочены однострочные плейсхолдеры Шага 1 во всех 6 языках.
  - **Перевод оставшихся 3 модулей на `Folio System v3.0`:**
    - Двуязычное A4 PDF (`case.css` `@media print` + `CasePrintSheet.tsx`) и автономное HTML-досье (`htmlExport.ts`, `htmlExportParts.ts`): архивная палитра `#F5F3EE` / `#FFFFFF` / `#171614`, цельный блок гарантий `#EFECE6`, `@page { size: A4 portrait; margin: 15mm; }`, 100% XSS-экранирование сохранено.
    - Дашборд `/stats` (`stats.css`): плоская табличная сетка `2×2`/`4×1`, 3-ячеечная матрица периода, полосы `4px`/`6px` без скруглений, мини-график `#171614` / `#8F8A80`.
    - Модал `AboutModal` (`about.css`): плоский диалог `#F5F3EE` (`560px`, `2px`, 0 теней), квадратная кнопка `44×44px`, строковые ссылки, плоский техблок `about.tech.*`.
    - Полностью удалены временные `--sc-*` алиасы из `tokens.css` (0 `#0b2545`, 0 `--sc-`, 0 физических CSS-свойств).
  - **ОТК v3.0:** `npm run check` зелёный — **40/40** автотестов в 5 файлах, **405** ключей i18n со 100% паритетом в 6 языках, основной бандл **98.32 КБ JS + 6.55 КБ CSS = 104.87 КБ gzip** (< 130 КБ), SW кэширует **17 ассетов**, максимум **197 строк** в TS/TSX (`≤ 200`).

- [x] **Спринт 12 (v3.0.1 — Релизная полировка):** Фикс мобильного HTML-досье, разрывов страниц PDF и документации для НКО *(ЗАВЕРШЁН)*
  - **Мобильная шапка и таблица HTML-досье (`htmlExportParts.ts`, `htmlExport.ts`):** добавлен `flex-wrap: wrap` и `overflow-wrap: anywhere` для `.doc-head` / `.doc-meta`, адаптивный блок `@media (max-width: 600px)` (вертикальная шапка, `.doc-meta { text-align: start }`, `.ev-st { white-space: normal }` при сохранении `nowrap` на десктопе и в печати); разделитель двуязычной кнопки печати в `.toolbar` заменён на ` · `.
  - **Разрывы страниц A4 PDF (`src/styles/case.css` `@media print` + `HTML_DOSSIER_CSS`):** снят `break-inside: avoid-page` с крупных секций (`.print-section`, `section`, `.print-block`, `.blk` → `break-inside: auto`), закреплён `break-after: avoid` строго на `h2`/`h3`/`.print-subhead`, и `break-inside: avoid` строго на атомарных блоках (`.print-safeguards`/`.safeguards-box`, `.print-incident`/`.inc`, `.print-photo-card`/`.photo-card`, `tr`).
  - **Документация для НКО v3.0 (`README.md`, `docs/NGO_VERIFICATION.md`):** полностью переписаны под актуальный продукт v3.0 (5-шаговый конструктор OAR / Пакт ЕС 2026 / EUAA / TJUE `C-199/12` и `C-148/13`, криптография `AES-256-GCM` + `PBKDF2-SHA256` 210k, `IndexedDB` v2, удаление EXIF/GPS, Zero-PII телеметрия с 5 событиями и 2-минутным гайдом аудита в DevTools, блок на испанском для испанских НКО, 0 устаревших упоминаний ЧС-модуля).

- [x] **Спринт 13 (v3.1 — Ребрендинг SoliCarta → Foliario и новые иконки):** *(ЗАВЕРШЁН)*
  - **Новые иконки Foliario (чистый Node.js + `zlib`, 0 новых npm-пакетов):**
    - `public/favicon.svg` заменён 1-в-1 на эталонный SVG (`512×512`, `#FFFFFF` / `#ECE8DF` / `#171614` / `#1F5E48`, сери́фная литера «F» + шалфейная закладка).
    - `tools/generate-icons.mjs` переписан на чистом Node.js (`zlib` + pure-JS PNG & baseline JPEG SOF0 декодер, **0 новых npm-пакетов**) с автоопределением фона по углам, авто-обрезкой bounding-box, area-average ресайзом и CLI-аргументом (`npm run icons`). Из `tools/icon-1.jpg` (1024×1024, фон `#F2F2EC`, не попадает в `dist/` и `sw.js`) сгенерированы `icon-192.png`, `icon-512.png` (~8% поле) и `icon-maskable-512.png` (полностью непрозрачный фон, все пиксели строго внутри безопасного круга `< 0.38`).
    - `src/ui/Icons.tsx` (`IconBrand`) и `AboutModal.tsx` / `about.css` обновлены на полноцветный знак Foliario.
  - **Ребрендинг UI, экспорта, манифеста, CORS и документации:**
    - Обновлены `public/manifest.webmanifest`, `index.html`, `package.json` (`description`), `.github/workflows/ci.yml`, `LICENSE`, `src/styles/tokens.css`, `src/config/contact.ts` (`getAuthorMailto` по умолчанию `'Foliario'`, при сохранении `email`/`repoUrl`).
    - Все 6 словарей (`ar, en, es, fr, ru, uk`) переведены на **Foliario** со 100% паритетом ключей; техблок `about.tech.storage` отражает `.foliario` и совместимость с `.solicarta`.
    - В `CasePrintSheet.tsx` и `htmlExport.ts` футер переведён на `foliario.org · CONFIDENCIAL`, имя скачиваемого HTML-досье — `foliario-dossier-<date>.html`.
    - В `worker/security.ts` в CORS-whitelist добавлены `https://foliario.org`, `https://www.foliario.org`, `https://foliario.semyonsychov.workers.dev` с сохранением legacy SoliCarta origins.
    - Обновлены `README.md`, `docs/AGENTS.md`, `docs/NGO_VERIFICATION.md` (включая точное имя IndexedDB `solicarta_vault_db`) и `docs/D1_SETUP.md`.
  - **100% обратная совместимость со старыми данными и деплоем:**
    - `wrangler.jsonc` (`name`, `database_name`), `DB_NAME = 'solicarta_vault_db'` и все `localStorage`-ключи не менялись.
    - `EncryptedEnvelopeSchema.format` принимает `'foliario-vault' | 'solicarta-vault'`; новые записи/бэкапы используют `'foliario-vault'` и расширение `.foliario`; `BackupRestoreControl.tsx` принимает `.foliario,.solicarta,.json`.
  - **ОТК v3.1:** `npm run check` зелёный — **41/41** тестов в 5 файлах, основной бандл **98.71 КБ JS + 6.56 КБ CSS = 105.27 КБ gzip** (< 130 КБ), SW кэширует **17 ассетов**, максимум **183 строки** среди изменённых TS/TSX (≤ 200).
