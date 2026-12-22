# Research: Today and the coach's pick

## R1 · Inputs come from the existing public interfaces

- **Decision**: the pick reads `PlanService.view()` (012), `RoleService.list()` and `get()`,
  `HistoryService.facts()` and the content snapshot. Item states (done by session or by hand) and
  readiness labels are taken from the plan view as they are; nothing re-matches sessions or
  re-computes readiness. `SessionFact` gains `dimensions: { id, name, score }[]` from the report
  (empty without one) for the weak-dimension source.
- **Rationale**: constitution VIII and the brief ("reuse 012's readiness computation and
  item-matching"). The plan view already runs reconcile and progress.
- **Alternatives**: reading `plan.yaml` directly (duplicates progress and readiness); a new
  history method for dimensions (the fact is the natural place; additive field).

## R2 · Candidates and the scoring formula

Candidates (only with a valid plan; D-190):

| Source | When | Practice prefill | Base |
|--------|------|------------------|------|
| `plan` | current-week item, state to-do, has a question or category, its type is practicable now (not in `LATER_TYPES`), layer is the foundation or an active role | `practiceParams(item)` (012 rule) | 50 |
| `round` | an active role's round, not done, dated today…today+14, whose name does not name only later types, and no current-week to-do item for that role and round | `role`, `round` | 40 |
| `dimension` | per (type, dimension) the latest score among graded sessions of the last 30 days (newest 5 graded), score ≤ 2, type practicable | `type` (+ `role` and empty `round` when the session's role is active) | 30 |
| `question` | per weak category (readiness row label `needs-work` or `almost`, or a weak dimension; practicable) the first never-practiced question by id | `question` | 20 |

Score = base + parts (each part is stored by name; zero parts are left out):

- `day` (plan): planned for today's weekday +15; for an earlier weekday this week (overdue) +10;
  no day +5; a later day 0.
- `round` (plan items with a round, round candidates): days until the round's date `d` in 0…14 →
  `(15 − d) × 3` (today 45, tomorrow 42, in 14 days 3). "The nearest hard date usually wins."
- `readiness`: the weakest label (`weakestReadiness`) of the plan's readiness rows for the
  candidate's type, in the candidate's layer (plus the foundation when it counts toward it; any
  layer for question candidates), and for its round when it has one (rows without a round count
  too): needs work +12, not measured +8, almost +6, on track 0.
- `dimension` (dimension candidates): `(3 − score) × 10` (score 1 → +20, 2 → +10).
- `balance` (plan items counting toward the foundation): +15 while the foundation's share of this
  week's done minutes (done items counting toward the foundation ÷ all done items; 0 when nothing
  is done) is below the plan's floor.
- `variety`: −10 when the candidate's type equals the type of the newest finished session.

Order: score descending, then source (`plan`, `round`, `dimension`, `question`), then key.
Candidates with the same prefill (same question, type, role and round) merge into the
higher-scored one, which keeps its parts and adds the other's reasons (at most 3).

- **Rationale**: deterministic, explainable in reasons, and each part maps to a spec source. Plan
  items carry the planner's judgment, so they start highest; an un-planned round tomorrow (82+)
  still beats an ordinary plan item (≈70), as the wireframe note asks.
- **Alternatives**: weights learned or chosen by the AI (not deterministic; brief says the AI only
  words and reorders the top 3); a single "urgency" number (not explainable per part).

## R3 · Cache and freshness

- **Decision**: `plans/main/picks.yaml` holds `day`, `basis` (first 16 hex of SHA-256 of JSON
  `[day, plan generatedAt, finished-and-answered sessions as "id:status:graded", top-3 keys]`),
  `generated_at`, `wording` (`coach`/`template`), `ai`, `failure`, `picks` (key, title, score,
  parts, reasons, in shown order) and `not_today` (keys for `day`). A read answers the saved
  reasons and order when `day` is today and `basis` matches; otherwise the deterministic ranking
  with template reasons and `wording: 'pending'`. `POST /api/picks/refresh` then words the
  current top 3; a matching file returns at once unless `force`.
- **Rationale**: D-006 (after each session, daily) and D-191 (never on the read path). Graded
  state is in the basis so the weak-dimension facts are fresh after grading; the top-3 keys cover
  plan rebuilds and hand marks that change the ranking.
- **Alternatives**: refreshing from the practice module's end hook (two calls when grading
  follows; couples practice to picks); time-based expiry only (misses sessions).

## R4 · The wording call

- **Decision**: one `forJob('coach').complete` with `promptId: 'coach/picks-system'`, the system
  prompt file and a request rendered from `coach/picks.md` listing candidates numbered 1…n (title,
  what it is, role, round and date, template reasons as facts). Answer schema:
  `{ picks: [{ number: 1-3, reasons: string(1-160)[1-3] }] (1-3) }`. Entries with a number above
  n are dropped; the rest must be each of 1…n once (else `invalid_output`, handled as a failure).
  Timeout 120 s. On any `AiFailure` the template wording is saved with `failure` = the failure's
  plain message, and logged with `console.warn`. Numbers instead of keys keep the fake script
  independent of state.
- **Alternatives**: free-text paragraph like the wireframe (harder to check, longer); keys in the
  answer (fake scripts would depend on ids).

## R5 · Not today

- **Decision**: `POST /api/picks/not-today { key }` (404 when the key is not among the shown
  picks) adds the key to `not_today` for today in the file (a new day starts an empty list), never
  calls the AI, and answers the view; the shown list skips set-aside keys and fills up from the
  ranking with template reasons. A refresh keeps the day's `not_today`, re-reading it inside the
  write queue so a concurrent Not today is not lost.

## R6 · Upcoming rounds and readiness summary

- **Decision**: Today lists active roles' rounds not done and dated today…today+14 (shared
  `upcomingRounds` then the window), oldest date first. Each gets `weakestReadiness` of the plan's
  rows for that role and round, else the role's rows without a round, else null. The Roles board
  card uses the weakest of all the role's rows; the foundation line uses the foundation's rows.
  Concern order: needs work, almost there, not measured yet, on track.
- **Rationale**: one summary rule over 012's labels; the formula itself stays in 012.

## R7 · Practice's default tab

- **Decision**: Practice opens on All options when the address has `tab=all`, `question`, `type`
  or `role`, or the navigation carries an earlier setup (Practice again); otherwise it waits for
  the picks view and opens Coach's pick when a plan exists. "See all options" sets the address to
  the top pick's prefill and selects All options. Today's "See all options" links to
  `/practice?tab=all`.

## R8 · E2E isolation

- **Decision**: the E2E library holds one plan, written only by `e2e/plan.spec.ts` (D-184). That
  file becomes serial: first "no plan → Today nudge and Practice on All options", then the plan
  journey, which now also opens Today after building, checks the pick (the Heron item) and its
  coach reasons, starts it, finishes the session and sees progress move ("1 of 2 done") and the
  pick change. The journey's role round is dated two days ahead of the real today so the item's
  round urgency makes it the pick whatever the fixture roles' dates are.
- **Alternatives**: a second server pair with its own library (slower startup); a fake clock for
  the server (would change every other spec's dates).

## R9 · One Practice prefill rule

- **Decision**: the plan link rule (D-183, D-189) moves to `packages/shared/src/practiceLinks.ts`
  as `practiceParams(...)` returning ordered `[key, value]` pairs; web `plan/links.ts` builds its
  URL from it and the server uses it for plan-item picks. Picks carry `practice` as those pairs
  (a record in the API) and the web builds `/practice?…`.
