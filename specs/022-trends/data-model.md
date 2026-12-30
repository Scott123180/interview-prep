# Data model: Trends

Nothing is stored. All entities are derived on read.

## SessionFact (extended, server `history/facts.ts`)

| Field | Type | Notes |
|-------|------|-------|
| … | | as 012/013/019 |
| delivery | `DeliveryMetrics[]` | the session's `delivery` front matter list (seconds, words, wpm, fillers, pauses); `[]` for typed sessions |

## ReadinessView (extended, shared `planApi.ts`)

| Field | Type | Notes |
|-------|------|-------|
| … | | as 012 |
| previous | `number \| null` (optional) | mean (one decimal) of the up to three graded sessions before the latest three |
| trend | `'up' \| 'down' \| 'steady' \| null` (optional) | `changeOf(mean, previous, 0.2)` |

## TrendsView (shared `trendsApi.ts`, `GET /api/trends`)

| Field | Type | Notes |
|-------|------|-------|
| library | boolean | a library folder is set |
| today | `YYYY-MM-DD` | the day the windows end |
| from | `YYYY-MM-DD` | first day of the last 30 days (today − 30) |
| types | `TypeTrend[]` | taxonomy order |
| weakest | `ItemTrend[]` | at most 3, lowest first |
| delivery | `DeliveryTrend \| null` | null without voice answers in the window |

### TypeTrend

| Field | Type | Notes |
|-------|------|-------|
| type | string | category id |
| name | string | category name, else the id |
| mean | number | 1-5, one decimal |
| sessions | int ≥ 1 | graded sessions in the window |
| readiness | `ReadinessView \| null` | foundation, no round, this category |

### ItemTrend

| Field | Type | Notes |
|-------|------|-------|
| id | string | rubric dimension id |
| name | string | from the newest session |
| mean | number | one decimal |
| previous | number \| null | earlier window, one decimal |
| change | direction \| null | threshold 0.2 |

### DeliveryTrend

| Field | Type | Notes |
|-------|------|-------|
| answers | int ≥ 1 | voice answers in the window |
| averageSeconds | int ≥ 0 | total seconds ÷ answers, rounded |
| fillersPerMinute | number \| null | null when total seconds is 0 |
| previousFillersPerMinute | number \| null | earlier window |
| fillersChange | direction \| null | threshold 0.5 |
| wpm | int \| null | null when total seconds is 0 |
| previousWpm | int \| null | earlier window |
| paceChange | direction \| null | threshold 10 |
