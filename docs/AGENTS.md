# AGENTS.md — Конституция разработки Foliario v3.1 (Phoenix Standard)

## Паспорт бренда
- **Название:** Foliario *(ранее SoliCarta)*
- **Домен:** `foliario.org` | Live Worker: `solicarta.semyonsychov.workers.dev` *(legacy: `solicarta.org`)*
- **ES:** `Foliario — Preparación privada de tu expediente de asilo`
- **EN:** `Foliario — Private asylum case preparation`
- **RU:** `Foliario — Приватная подготовка кейса на убежище`

## Бронебойные инварианты (нарушение запрещено)
1. **Код отдельно от текстов:** Никакого хардкода пользовательских фраз в `src/`. Все словари — `content/i18n/{ar,en,es,fr,ru,uk}.json` (100% паритет ключей проверяется автотестом); `es.json` статичен, остальные 5 строго lazy-load.
2. **Лимит размера файла:** Строго **≤ 200 строк** на любой `.ts`/`.tsx` файл в `src/` и `worker/`.
3. **Фокус продукта (v3.1):** Приложение сфокусировано исключительно на приватной подготовке кейса на убежище: пошаговый конструктор, автопроверка пробелов, зашифрованные фото/PDF-вложения, двуязычная печать PDF, автономное HTML-досье для адвоката и переносимый зашифрованный бэкап `.foliario` (с полной обратной совместимостью с `.solicarta` v1/v2).
4. **Крипто-сейф «Мой кейс» (Zero-PII):** Хранение только на устройстве в `IndexedDB` (`solicarta_vault_db`, раздельные хранилища `vault` и `attachments`) с шифрованием `AES-256-GCM` + `PBKDF2` (Web Crypto API) по паролю + `navigator.storage.persist()`. Кнопка «Скрыть» мгновенно стирает ключ из RAM и отзывает все превью `ObjectURL`. Запрещено отправлять любые данные кейса в сеть.
5. **Человеческий язык без технарского жаргона:** Термины (`AES-256-GCM`, `PBKDF2`, `IndexedDB`, `Zero-PII`, `Cache API`, `.foliario`, `.solicarta`, `Web Crypto`) запрещены на пользовательских экранах и разрешены строго внутри технического блока для НКО (`about.tech.*`).
6. **Готовность к масштабу и RTL:** Только логические CSS-свойства (`margin-inline`, `padding-inline`, `border-inline-start`, `text-align: start/end`), 0 внешних шрифтов, 0 системных эмодзи в `src/` и `content/` (только чистые SVG), бандл < 150 КБ gzip.
7. **Защищённая анонимная телеметрия (D1):** Офлайн-очередь строго анонимных кодов событий кейса (`app_open`, `case_start`, `step_view`, `case_export`, `feedback`; `module: 'case'`) → `/api/event` (строгий whitelist + `env.DB.batch()` + лимит 8 КБ + очистка `scenario_id`). Публичный дашборд `/stats` агрегируется с 5-мин Edge Cache API; детальная диагностика `/api/stats/detail` защищена `STATS_SECRET`.
8. **Обязательный ОТК:** Перед каждым коммитом запускать `npm run check` (`tsc --noEmit` + `vitest run` + `vite build` + `generate-sw.mjs`). В Android VSCodroid CLI запускается через `node ./node_modules/...` (уже прописано в `package.json`).
9. **Ритуал конца спринта:** В конце спринта обновить `docs/STATUS.md`, прогнать `npm run check`, сделать `git push origin main` и провести визуальный аудит (Шлюз 4).
