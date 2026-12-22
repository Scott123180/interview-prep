# Data model: Today and the coach's pick

Files use snake_case keys; API objects camelCase. Shapes in `packages/shared/src/picks.ts`.

## Constants

- `PICK_SOURCES`: `plan`, `round`, `dimension`, `question` (in tie-break order).
- `PICK_BASE`: plan 50, round 40, dimension 30, question 20.
- `PICK_LIMITS`: horizon 14 days; recent feedback 30 days and the newest 5 graded sessions; weak
  dimension score ≤ 2; reasons 1-3 of ≤ 160 characters; shown picks 3 (pick + 2 alternates).
- `WORDINGS`: `coach`, `template` (file); the view adds `pending`.
- `READINESS_CONCERN`: `needs-work`, `almost`, `not-measured`, `on-track`.

## Candidate (server, not stored)

| Field | Type | Notes |
|-------|------|-------|
| `key` | string | `item:<id>`, `round:<slug>:<round name>`, `dimension:<type>:<dimension id>`, `question:<id>` |
| `source` | PickSource | |
| `title` | string | item title; "Practice for <Company>: <round>"; "<Type> drill: <Dimension>"; question title |
| `kind` | PlanKind \| null | the item's kind; `mock` for rounds, `drill` for dimensions and questions |
| `minutes` | int \| null | the item's minutes, else null |
| `type` | category id \| null | the practice type (round: from its name, D-153) |
| `layer` | `foundation` \| role slug | role work: the role; else foundation |
| `also` | layer ids | plan items only |
| `round` | `{ name, date }` \| null | |
| `planItem` | item id \| null | |
| `practice` | `Record<string,string>` | ordered prefill (`role`, `round`, `question` or `type`) |
| `parts` | `Record<part, number>` | `base`, `day`, `round`, `readiness`, `dimension`, `balance`, `variety` |
| `score` | number | sum of parts |
| `reasons` | string[] 1-3 | template reasons |

## Picks file (`plans/main/picks.yaml`)

| Field | Type | Rule |
|-------|------|------|
| `day` | `YYYY-MM-DD` | the local day the file is for |
| `not_today` | string[] | keys set aside on `day`; default [] |
| `generated_at` | ISO time | optional: absent until worded |
| `basis` | 16 hex | optional; fingerprint (research R3) |
| `wording` | `coach` \| `template` | optional |
| `ai` | `{ provider, model, effort }` | optional; the coach job used or tried |
| `failure` | text ≤ 300 | optional; the plain failure message when `wording: template` |
| `picks` | `[{ key, title, score, parts, reasons }]` ≤ 3 | shown order (after the coach's reorder); default [] |

An unreadable or invalid file is treated as absent and replaced on the next write.

## API objects

- `PickView = { key, source, title, facts: string ("Mock · 30 min"), forRole: { slug, name } |
  null, counts: string[] (other layers' names it counts toward), fromPlan: boolean, round: {
  name, date } | null, reasons: string[], practice: Record<string,string>, score: number }`
- `PicksView = { library: boolean, hasPlan: boolean, today: day, pick: PickView | null,
  alternates: PickView[] (≤ 2), wording: 'coach' | 'template' | 'pending', failure: string |
  null, generatedAt: ISO | null, setAside: int, coach: AiUsed }`
- `NotTodayInput = { key: string }`; `RefreshInput = { force?: boolean }`
- `TodayView = { library, today, roles: { active: int, next: { slug, company, name, date } | null
  }, plan: TodayPlan | null, upcoming: UpcomingRound[], lastSession: LastSession | null, inbox: {
  new: int }, unconfirmed: { slug, company }[], readiness: ReadinessView[] }`
- `TodayPlan = { week: int | null, ended: boolean, done: int, planned: int, plannedMinutes,
  availableMinutes, items: TodayItem[] }` (current week; `planned` excludes skipped items)
- `TodayItem = { id, title, layer, layerName, kind, minutes, status }` (items whose day is today)
- `UpcomingRound = { slug, company, title, name, date, days: int, readiness: ReadinessView | null }`
- `LastSession = { id, startedAt, type: string, signal: HiringSignal | null, graded: boolean }`

## State

- Picks file: absent → worded (`coach`) or template (`template` + `failure`) → stale (day or
  basis differs; still on disk) → worded again. `not_today` grows during a day and resets on the
  next day.
