# AGENTS.md — Правила разработки SoliCarta

## Паспорт бренда
- Название: **SoliCarta**
- Домен: **solicarta.org** (Pages: `solicarta.pages.dev`)
- ES: `SoliCarta — Comunicación clara en emergencias y trámites`
- EN: `SoliCarta — Clear communication in emergencies & legal cases`
- RU: `SoliCarta — Ясная коммуникация в ЧС и подготовка кейса`

## Жесткие правила
1. **Код отдельно от текстов:** Весь текст интерфейса и карточек — в `content/i18n/{es,ru,en}.json`; графы квизов — в `content/scenarios/*.json`; кнопки сотрудника — в `content/officer_replies.json`.
2. **Лимит файла:** Максимум 200 строк на любой файл в `src/`.
3. **Offline-First:** Все ЧС-сценарии и кейс обязаны работать без интернета (кэшируются `sw.js`).
4. **Zero-PII:** Данные кейса хранятся только в браузере (`localStorage`/`IndexedDB`). Телеметрия (`/api/event`) отправляет только анонимные коды событий без IP и персональных данных.
5. **Юридический щит:** SoliCarta — инструмент коммуникации и структурирования фактов, не меддиагноз и не юрконсультация. Кнопка `112` и дисклеймер обязательны.
6. **Барьер качества:** Перед каждым коммитом обязателен `npm run check` (`typecheck` + `test` + `build`).
