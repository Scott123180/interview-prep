# API: Prep plan (012)

All JSON. Errors are the shared `ApiError`. Writes without a library folder: 409 `no_library`.
Every read and write first reconciles moved round dates (research R6).

| Method | Path | Body | Answer |
|--------|------|------|--------|
| GET | `/api/plan` | — | `PlanView` (no library: `library: false`, `plan: null`) |
| GET | `/api/plan/intake` | — | `IntakeView` |
| POST | `/api/plan` | `IntakeInput` | `PlanView` after saving the intake and building the plan. 422 `validation_failed` with `fields` (unknown level, role not active, horizon out of range…); 502 `ai_failed` with the failure's plain message; 502 `plan_rejected` with the reason. The intake is saved in every case past validation; the plan only on success |
| PUT | `/api/plan/items/:id` | `{ status: 'todo' \| 'done' \| 'skipped' }` | `PlanView`. 404 `not_found` (no plan or no item); 409 `done_by_session` ("A finished session marks this item done.") |
| PUT | `/api/plan/rules` | `RulesInput` | `PlanView`; logs a `rules` change when anything changed. 422 `validation_failed` (`foundationFloor`: "Keep the foundation at 25% or more.") |
| POST | `/api/plan/changes/:id/undo` | — | `PlanView`. 404 `not_found`; 409 `already_undone` ("This change was already undone."); 409 `overtaken` ("A later change moved these items. Undo it first.") |

Inbox entries in `PlanView.changes` are undone with 010's `POST /api/inbox/changes/:id/undo`.

## Server module interfaces (public)

- `createPlanService({ content, ai, roles: Pick<RoleService,'list'|'get'>, history: Pick<HistoryService,'facts'>, inbox: Pick<Inbox,'changes'>, now? })`
  → `{ view, intake, build, setStatus, saveRules, undo }`.
- `HistoryService.facts(): Promise<SessionFact[]>` (new).
- `Inbox.changes(): Promise<ChangeView[]>` (new; all applied changes newest first, with `undoneAt`).
