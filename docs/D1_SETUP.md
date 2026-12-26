# Мини-гайд: подключение Cloudflare D1 (`DB`) и секрета `STATS_SECRET`

Подключение выполняется за 3 минуты прямо в **Cloudflare Dashboard UI** (без локального `wrangler` CLI).

## Шаг 1. Создайте базу D1
1. Откройте [dash.cloudflare.com](https://dash.cloudflare.com) → **Storage & Databases** → **D1 SQL Database**.
2. Нажмите **Create** → задайте имя: `solicarta-db` → регион **WEUR** (Западная Европа, рядом с Испанией) → **Create**.

## Шаг 2. Примените SQL-схему (таблица + индексы)
1. Внутри `solicarta-db` откройте вкладку **Console**.
2. Вставьте весь SQL-блок ниже (эквивалент `migrations/0001_telemetry.sql` + `migrations/0002_telemetry_indexes.sql`) и нажмите **Execute**:

```sql
CREATE TABLE IF NOT EXISTS telemetry_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  event TEXT NOT NULL,
  module TEXT NOT NULL,
  scenario_id TEXT,
  step_id TEXT,
  outcome TEXT,
  lang TEXT NOT NULL,
  app_version TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_telemetry_event_ts ON telemetry_events (event, ts);
CREATE INDEX IF NOT EXISTS idx_telemetry_scenario ON telemetry_events (scenario_id, outcome);
CREATE INDEX IF NOT EXISTS idx_telemetry_ts ON telemetry_events (ts);
CREATE INDEX IF NOT EXISTS idx_telemetry_lang_ts ON telemetry_events (lang, ts);
```

## Шаг 3. Привяжите `DB` к Worker `solicarta`
1. Перейдите в **Compute (Workers)** → **Workers & Pages** → выберите Worker `solicarta`.
2. Откройте **Settings** → **Bindings** → нажмите **Add**.
3. Выберите **D1 database**:
   - **Variable name:** `DB` *(строго заглавными)*
   - **D1 database:** `solicarta-db`
4. Нажмите **Save / Deploy**.

## Шаг 4. (Опционально) Задайте `STATS_SECRET` для детального API НКО
Для защиты расширенного эндпоинта `GET /api/stats/detail` (детализация по подкарточкам, ответам сотрудников и версиям):
1. В `solicarta` → **Settings** → **Variables and Secrets** → нажмите **Add**.
2. Тип: **Secret** (зашифровано).
   - **Variable name:** `STATS_SECRET`
   - **Value:** длинная случайная строка от 24 символов (например, сгенерированная в менеджере паролей).
3. Нажмите **Save / Deploy**.

> Если `STATS_SECRET` не задан, публичный `/stats` и `/api/stats` продолжают работать, а `/api/stats/detail` безопасно возвращает `503` (никогда не открывается публично).

## Шаг 5. (Опционально) Дополнительные домены `ALLOWED_ORIGINS`
По умолчанию `POST /api/event` принимает запросы с текущего origin воркера, `https://foliario.org`, `https://www.foliario.org`, `https://foliario.semyonsychov.workers.dev`, а также legacy-доменов `https://solicarta.org`, `https://www.solicarta.org` и `https://solicarta.semyonsychov.workers.dev`.
Если подключите дополнительный кастомный домен, добавьте переменную **Text** `ALLOWED_ORIGINS` со списком через запятую.

## Проверка после подключения
1. Откройте приложение → пройдите любой сценарий ЧС → покажите карточку → нажмите «Да, помогло».
2. Откройте `https://solicarta.semyonsychov.workers.dev/api/stats` — поле `"status"` должно стать `"ok"`, а счётчики > 0; при повторном запросе заголовок ответа `X-Stats-Cache` станет `HIT` (кэш 5 минут).
3. Откройте `https://solicarta.semyonsychov.workers.dev/stats` — убедитесь, что отображаются KPI, воронка, % «Помогло», разбивка по сценариям и языкам.
