# Data model: Prep plan

Files use snake_case keys (like role files); API objects use camelCase. Shapes in
`packages/shared/src/plan.ts` (files) and `planApi.ts` (API).

## Constants

- `PLAN_KINDS`: `mock`, `drill`, `review`, `story`, `research-later` (labels Mock, Drill,
  Review, Story, Research later).
- `WEEKDAYS`: `mon` … `sun`.
- `FOUNDATION = 'foundation'`.
- `PLAN_SOURCES` (log): `generation`, `revision`, `rules`, `auto-adjust`; the view adds `inbox`.
- `ITEM_STATES`: `todo`, `done`, `skipped`; hand state stored as `status: done | skipped`.
- `PLAN_LIMITS`: weeks 1-12; hours 1-40 in steps of 0.5; minutes 5-240; items per week ≤ 20;
  title ≤ 120; reason ≤ 300; summary ≤ 300; note ≤ 600; theme ≤ 120; condition ≤ 160; notes ≤
  10,000; current role ≤ 160; floor 25-75 (default 25); max mocks 1-7 (default 3); readiness
  target 1-5; targets ≤ 40.

## Intake (`plans/main/intake.yaml`; API `IntakeInput`)

| Field (file / API) | Type | Rule |
|--------------------|------|------|
| `tracks` | `('em'|'ic')[]` | 1-2, unique |
| `target_levels` / `targetLevels` | `{ em?, ic? }` level ids | one per chosen track, a level of that track |
| `weeks` | int 1-12 | exactly one of `weeks`, `until` |
| `until` | `YYYY-MM-DD` | after today, within 12 weeks of the start |
| `weekly_hours` / `weeklyHours` | number | 1-40, multiple of 0.5 |
| `days` | weekday[] | ≥ 1, unique, kept in week order |
| `level_today` / `levelToday` | level id | optional, any track |
| `current_role` / `currentRole` | text ≤ 160 | optional, one line |
| `roles` | role slug[] | active roles (not archived, not closed); may be empty |
| `self_ratings` / `selfRatings` | `{ <category id>: 1-5 }` | taxonomy categories only |
| `notes` | text ≤ 10,000 | optional |
| `saved` | ISO time | file only, set on save |

## Plan (`plans/main/plan.yaml`)

| Field | Type | Rule |
|-------|------|------|
| `start` | day | a Monday |
| `weekly_minutes` | int | 60-2,400 |
| `rules` | `{ practice_days: weekday[] ≥ 1, max_mocks_per_week: 1-7, foundation_floor: 25-75 }` | |
| `generated` | ISO time | stamp of this build |
| `generated_with` | `{ provider, model, effort }` | |
| `note` | text ≤ 600 | the planner's coach note |
| `layers` | Layer[] | first is `foundation`; others unique role slugs |
| `weeks` | Week[] 1-12 | week number = position |
| `readiness` | Target[] ≤ 40 | |

**Layer**: `id` (`foundation` or a role slug), `summary` (≤ 300), `rounds` (`[{ name, date }]`,
overlays only: the round dates it is keyed to).

**Week**: `theme` (≤ 120), `items` (≤ 20, may be empty).

**Item**: `id` (`i<n>`, unique in the plan), `title`, `layer` (a plan layer), `also` (plan layers,
default []), `kind`, `minutes` (5-240), `day?`, `category?`, `question?`, `collection?`, `round?`
(overlay items), `condition?`, `reason`, `status?` (`done` | `skipped`, hand state only).

**Target**: `layer`, `round?`, `category`, `target` (1-5, one decimal).

Load checks beyond the schema (errors name the field): `start` is a Monday; item layers and
`also` are plan layers; ids unique; target layers are plan layers.

## Change lines (`plans/main/changes.jsonl`)

`ChangeLine = { id: "p<n>", at: ISO, source, summary (≤ 300), reason? (≤ 300), before: Patch,
after: Patch, trimmed?: [{ week, title, why }], round?: { layer, name, from, to } }`
`UndoLine = { id: "p<n>", at, undo: "p<m>" }`
`Patch = { plan?: PlanFile | null, generated?: ISO, rules?: Rules, items?: [{ id, week, day: weekday | null }] }`

Bad lines are skipped and reported as field `line <n>`.

## SessionFact (history module, server only)

`{ id, day, started, status: 'active'|'completed'|'ended-early'|'interrupted', type, questions:
string[], role: string | null, round: string | null, answered: boolean, score: number | null }`

## API objects (`planApi.ts`)

- `IntakeView = { library, file: string | null, intake: IntakeInput | null, issue: FileIssue | null,
  hasPlan: boolean, planner: AiUsed }`
- `PlanView = { library, file: string | null, issue: FileIssue | null, today: day, planner: AiUsed,
  plan: PlanBody | null, changes: ChangeEntry[], changeIssues: FileIssue[] }`
- `PlanBody = { start, end, weeklyMinutes, currentWeek: int | null, ended: boolean, generatedAt,
  generatedWith: AiUsed, note: { at, text } | null, rules: Rules, layers: LayerView[], weeks:
  WeekView[], readiness: ReadinessView[], notInPlan: { slug, name }[] }`
- `Rules = { practiceDays, maxMocksPerWeek, foundationFloor }` (also `RulesInput`)
- `LayerView = { id, kind: 'foundation' | 'role', name, title: string | null, summary, share: int,
  next: { name, date } | null, roleState: 'active' | 'closed' | 'archived' | 'missing' | null }`
- `WeekView = { number, start, end, theme, plannedMinutes, availableMinutes, foundationMinutes,
  current: boolean, flags: { kind: 'over-capacity' | 'mocks' | 'floor', message }[], items:
  ItemView[] }`
- `ItemView = { id, title, layer, also, kind, minutes, day | null, category | null, categoryName |
  null, question | null, questionTitle | null, collection | null, round | null, condition | null,
  reason, status, doneBy: 'you' | 'session' | null, session: string | null }`
- `ReadinessView = { layer, layerName, round | null, category, categoryName, target, mean | null,
  sessions: int, label: 'not-measured' | 'needs-work' | 'almost' | 'on-track' }`
- `ChangeEntry = { key: 'plan:p3' | 'inbox:c2', id, at, source: PlanSource | 'inbox', summary,
  reason | null, details: string[], undoneAt | null }`
- `ItemStatusInput = { status: 'todo' | 'done' | 'skipped' }`

## State transitions

- Item: `todo` ⇄ `done` (hand) ⇄ `skipped` (hand); `todo` → done by session (derived; hand
  changes refused while the session exists, 409 `done_by_session`).
- Plan: none → built (`generation`) → rebuilt (`revision`) …; undo of the latest build steps back.
