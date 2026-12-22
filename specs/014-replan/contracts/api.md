# API: Re-plan (014)

All JSON; errors are the shared `ApiError`. Every read and write first reconciles round dates
(012) and runs the roll forward (research R3). Writes without a library: 409 `no_library`.

| Method | Path | Body | Answer |
|--------|------|------|--------|
| GET | `/api/plan` | — | `PlanView`; `plan.schedule` added |
| GET | `/api/today` | — | `TodayView`; `plan.schedule` added |
| GET | `/api/plan/catch-up` | query `week?` | `CatchUpView` with the deterministic options' previews for their default inputs (no write besides 012's reconcile and the roll). `week` scopes to that week's options (`week-trim`, `week-move`); 422 `validation_failed` when the week is not this week or later |
| POST | `/api/plan/catch-up/preview` | `ReplanInput` | `ReplanPreview`. Deterministic options: no write. `rebuild`: one planner call, the proposal saved to `proposal.yaml`; 502 `ai_failed` (plain message), 502 `plan_rejected` (reason). 404 `not_found` without a plan; 422 `validation_failed` (`extraHours`, `weeks`, `role`, `week`) |
| POST | `/api/plan/catch-up/apply` | `ReplanInput & { basis }` | `PlanView` after writing the plan and one `re-plan` line. 409 `stale` ("Your plan changed since this preview. Look at the new preview before you apply."); 404 `not_found` (no plan; rebuild without a saved proposal); 422 as preview |
| POST | `/api/plan/changes/:id/undo` | — | 012; a `re-plan` line restores the previous plan, keeping hand `done` marks made since |

## Server module interface (public, `plan/index.ts`)

- `PlanService` gains `catchUp(week?: number)`, `preview(input)`, `apply(input & { basis })`.
- Exported for 015: `diffOf`, `Proposal` type (via `plan/index.ts`).
