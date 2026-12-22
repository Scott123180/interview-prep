# API: Today and the coach's pick (013)

All JSON; errors are the shared `ApiError`.

| Method | Path | Body | Answer |
|--------|------|------|--------|
| GET | `/api/picks` | — | `PicksView`. Never calls the AI; `wording: 'pending'` when the saved file is out of date |
| POST | `/api/picks/refresh` | `RefreshInput` | `PicksView` after wording the current top 3 (one coach call shared by concurrent requests; none when the file is fresh and `force` is not set, or when there is no candidate). AI failures answer 200 with `wording: 'template'` and `failure`. No library: 409 `no_library` |
| POST | `/api/picks/not-today` | `NotTodayInput` | `PicksView`. 404 `not_found` ("That pick is no longer offered.") when the key is not shown; 409 `no_library` |
| GET | `/api/today` | — | `TodayView` (no library: `library: false`, empty parts) |

## Server module interfaces (public)

- `createPickService({ content, ai, plans: Pick<PlanService,'view'>, roles: Pick<RoleService,'list'|'get'>, history: Pick<HistoryService,'facts'>, now? })`
  → `{ view, refresh, notToday }`.
- `createTodayService({ plans: Pick<PlanService,'view'>, roles: Pick<RoleService,'list'|'get'>, history: Pick<HistoryService,'list'>, inbox: Pick<Inbox,'view'>, now? })` → `{ view }`.
- `SessionFact.dimensions: { id, name, score }[]` (history, additive).
