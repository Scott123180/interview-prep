# Data model: Re-plan when behind schedule

Files use snake_case keys; API objects camelCase. File shapes in `packages/shared/src/plan.ts`
(012, extended), API shapes in `packages/shared/src/replan.ts` (new).

## Constants (`REPLAN_LIMITS`)

- `slightShare`: 25 (% of weekly minutes: at most this much missed is "slightly behind").
- `watchDays`: 14 (rounds watched); `nearDays`: 28 (value +1).
- `extraHours`: 0.5-20, step 0.5, default 2; `extraWeeks`: default 2; `extraStep`: 30 min.
- `SCHEDULE_STATES`: `on-track`, `slightly-behind`, `behind`, `at-risk` (labels "On track",
  "Slightly behind", "Behind", "At risk").
- `REPLAN_OPTIONS`: `trim`, `add-time`, `narrow`, `pause`, `week-trim`, `week-move`, `rebuild`.
  Labels: Trim to essentials, Add time, Narrow focus, Pause for a week, Trim to essentials, Move
  to later weeks, Rebuild the remaining weeks.
- `PLAN_SOURCES` gains `re-plan` (label "Re-plan").
- Value weights (research R4): kind `{ mock: 3, drill: 2, story: 2, review: 1, research-later: 0 }`,
  round +3 / +1, readiness `{ needs-work: 2, almost: 1, not-measured: 1, on-track: -1 }`, shared +1.

## File additions (backward compatible, all optional)

| File | Field | Type | Rule |
|------|-------|------|------|
| `plan.yaml` week | `extra_minutes` | int 0-1,200 | Add time; capacity = `weekly_minutes + extra_minutes` |
| `plan.yaml` item | `rolled` | `true` | set when the roll forward moved it; never cleared |
| `changes.jsonl` change line | `details` | string[] ≤ 60 | one line per change of a re-plan |
| `changes.jsonl` change line | `source` | + `re-plan` | |

## Proposal file (`plans/main/proposal.yaml`, rebuild only; 015 may add its own)

| Field | Type | Rule |
|-------|------|------|
| `option` | `rebuild` | |
| `basis` | 16 hex | basis of the plan it was made from |
| `made` | ISO time | |
| `ai` | `{ provider, model, effort }` | the planner used |
| `plan` | PlanFile | the plan as it would be |
| `notes` | `{ <item id>: reason }` | reasons shown in the preview |
| `warnings` | string[] | e.g. the enforcement's trimmed items |

Invalid or missing: "Ask the planner again." (404 `not_found` on Apply).

## Server-only shapes

- `Proposal = { option, label, summary, basis, plan: PlanFile, notes: Map<id, string>,
  warnings: string[], kept: string[] (must-do ids) }`.
- `ReplanContext = { plan, progress, today, current: int, names: Map<layer, string>,
  categories: Map<id, name>, readiness: ReadinessView[] }`.

## API objects

- `ScheduleView = { state, label, headline: string | null, reasons: string[], missed: { items,
  minutes, weeks }, rounds: WatchedRound[] }`
- `WatchedRound = { layer, layerName, name, date, days, openItems, openMinutes, minutesLeft,
  missedItems, atRisk }`
- `ReplanInput = { option, week?: int, extraHours?: number, weeks?: int, role?: string }`
- `DiffEntry = { kind: 'drop' | 'keep' | 'move' | 'add', id, title, layerName, fromWeek: int |
  null, toWeek: int | null, reason }`
- `DiffWeek = { number, plannedBefore, plannedAfter, availableBefore, availableAfter }`
- `DiffTarget = { layerName, round: string | null, categoryName, label, minutesBefore,
  minutesAfter }`
- `ReplanPreview = { option, label, summary, basis, input: ReplanInput, changes: DiffEntry[],
  weeks: DiffWeek[], readiness: DiffTarget[], warnings: string[] }`
- `OptionView = { id, label, summary, recommended, available, note: string | null, input:
  ReplanInput, preview: ReplanPreview | null }`
- `CatchUpView = { library, hasPlan, today, schedule: ScheduleView | null, week: int | null,
  ended: boolean, options: OptionView[], roles: { id, name }[], weeksLeft: int, rebuild: {
  planner: AiUsed, proposal: ReplanPreview | null } }`
- `PlanBody.schedule: ScheduleView` (012, additive); `TodayPlan.schedule: ScheduleView` (013,
  additive).

## State transitions

- Schedule state: derived on every read; no stored state.
- Item: `todo` → rolled forward once (`rolled: true`); dropped by a re-plan → removed (this week
  or later) or `skipped` (earlier weeks).
- Plan: built → re-planned (`re-plan` line, new `generated` stamp) → undone (previous plan back).
