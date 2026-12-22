# Research: Re-plan when behind schedule

All rules here are pure functions over the plan file, the item states from 012's `progressOf`, and
today's date. Constants live in `packages/shared/src/replan.ts` (`REPLAN_LIMITS`).

## R1. Due day, counted items and missed items (FR-002)

- Due day of an item = `dayInWeek(start, week, item.day)`, or the week's Sunday when it has no day.
- *Counted* items: no `condition`, kind not `research-later`.
- *Missed*: counted, state `todo` (not done by hand or session, not skipped), due day < today.
- Missed minutes `B` = sum of missed minutes; span = number of plan weeks from the earliest missed
  item's week through the current week.
- No current week (plan not started or ended): state `on-track`, no reasons, nothing rolls.
- Alternatives: pro-rating the current week by days elapsed (harder to explain, "about 40% of
  this week" is not a fact the person can check); counting conditional items (they may never
  apply; 012 shows them as "If: …").

## R2. Watched rounds and states (FR-003, FR-004)

- Watched rounds: each overlay anchor `{ name, date }` (012 keeps them in step with the role
  files on every read) with `today ≤ date ≤ today + 14`.
- Open items of a round: counted to-do items of that overlay whose `round` is that round or
  empty, and whose due day ≤ the round's date (missed ones included).
- Time left before the round: practice days `d` with `today ≤ d < date`, times
  `weekly_minutes / practice days a week`, rounded down.
- At risk ⇔ an open item is missed, or open minutes > time left.
- State: `at-risk` if any watched round is at risk; else `behind` if `B > 25% × weekly_minutes`;
  else `slightly-behind` if `B > 0`; else `on-track`.
- Reasons (in order): "4 items missed (3.5 h) over 2 weeks." (or "1 item missed (30 min) this
  week."); per round at risk "Larkspur Systems's Onsite is in 9 days with 3 items open (2.5 h)."
  ("is today", "is tomorrow"); then the next watched rounds not at risk as context ("Kestrel
  Health's Recruiter screen is in 4 days.").
- Headline (Today banner): at risk → the first at-risk round reason; else "N items behind (X h)."
- Alternatives: a percent-of-plan threshold (a long plan would hide a bad week); one fixed number
  of hours (does not scale with a 2 h vs 10 h week).

## R3. Roll forward (FR-007, FR-008, D-006)

- Runs inside 012's `current()` after the round reconcile, only when `0 < B ≤ 25% × W`.
- Candidates: missed items without `rolled: true`, oldest due first.
- Each moves to the first *slot* (R5) from the current week on, before its deadline (R4),
  respecting the room (R5) and the mock limit. When moved, the item gets `rolled: true`.
- Logged as one `auto-adjust` line: summary "Moved 2 missed items forward: Estimates drill → Thu,
  Safety story → week 3.", reason "You were slightly behind, so missed items moved to days with
  room.", `before: { items }`, `after: { generated, items }` (012's position patch). Undo puts
  them back; `rolled` stays true, so they never roll again (FR-008).
- No AI; nothing moves when none fits (no line written).

## R4. Deadlines, value and must-do (FR-010)

- Deadline of an overlay item: the anchor date of its `round` when keyed; else the overlay's
  next anchor date ≥ today when the item's original due day is before it; else none. Foundation
  items have none. A placement is allowed only when its due day < the deadline (and ≤ plan end).
- Value: kind (mock 3, drill 2, story 2, review 1, research-later 0) + round (+3 when the item's
  deadline is within 14 days, else +1 within 28; see D-219) + readiness (the weakest label of
  the plan's targets with the item's category in a layer it counts toward: needs-work +2, almost
  +1, not-measured +1, on-track −1, none 0) + shared (+1 when `also` is not empty). Ties keep plan
  order (week, then position).
- Must-do: open items whose layer is one of the overlays with the nearest anchor date ≥ today and
  whose deadline is that date. Must-do items are placed first and never dropped by Trim.
- Reasons used in previews: dropped → "<Category> is already on track" when the readiness part is
  −1, "research can wait" for research-later, "keeps the foundation at 25%" for floor drops, else
  "lowest impact on your readiness"; kept must-do → "must-do for <Company>'s <round> (<Mon D>)";
  moved → "no room in week N" or "missed; moved to this week's free time".

## R5. Room, slots and placement (FR-011–FR-014, FR-023)

- Capacity of a week = `weekly_minutes + extra_minutes` (new optional week field).
- Room of a week for a set of moving items = capacity − minutes of the week's items that stay.
  For the current week also at most `capacity × practice days left (today on) ÷ practice days a
  week` − minutes of staying to-do items due today or later; zero when no practice day is left.
- Slot: in the current week, the item keeps its day when it is a practice day ≥ today, else gets
  the first practice day ≥ today (items without a day stay without one); in a later week it keeps
  its day (moved to the nearest practice day when its day is not one).
- `place(pool, …)`: pool sorted must-do first, then value desc, then plan order; each item tries
  its own week (missed: the current week), then each later week up to the plan end, taking the
  first slot whose due day is before its deadline, with room and below the mock limit. Mode
  `drop`: unplaced items are dropped; mode `keep`: they stay where they were and are listed as
  "still doesn't fit".
- Floor (Trim only): afterwards, per week from the current one, while the foundation share is
  below the floor, drop the lowest-value placed overlay-only non-must-do item of that week.
- Dropping: an item whose week is before the current week becomes `status: skipped`; else it is
  removed (FR-015).

## R6. The options

| Option | Pool | Capacity | Mode | Notes |
|--------|------|----------|------|-------|
| `trim` (Trim to essentials) | missed + to-do items of weeks ≥ current | as is | drop + floor | recommended |
| `add-time` (Add time) | same | +extra on `weeks` weeks from the current one | keep | extra = smallest 30-min step ≤ max hours that places everything, else the max |
| `narrow` (Narrow focus) | same minus the set-aside role's open items, except its items due on/before its next anchor when that is within 14 days | as is | keep | the set-aside items are dropped; default role: the overlay with the furthest next anchor (undated last = furthest), ties → later in the plan; unavailable with no overlay |
| `pause` (Pause for a week) | — | as is | — | adds a week (≤ 12); soft open items shift one week (missed → current + 1); tied items stay (missed tied → current week slot); last week's items stay when the plan already has 12 weeks |
| `week-trim` (Trim to essentials, one week) | to-do items of week w | as is | drop + floor | latest week = w (no spill) |
| `week-move` (Move to later weeks) | to-do items of week w | as is | keep | lowest-value items leave first; others stay |
| `rebuild` | — | — | — | R7 |

- Tied (Pause): keyed to a round, or an overlay item whose shifted due day would not be before
  its deadline.
- Summaries (card lines): trim "Keep 6 must-do items, drop 5 lower-impact ones. Still 5 h/week."
  (or "Nothing to drop: everything left fits."); add-time "+2 h/week for 2 weeks. Keeps
  everything." (or "… 2 items still don't fit."); narrow "Foundation and Northwind Robotics only;
  Kestrel Health keeps 1 item before its Recruiter screen."; pause "Move 8 items a week later; 2
  tied to interviews stay. The plan ends Jan 17."; week-trim "Drop 2 items to fit 5 h."; week-move
  "Move 2 items to later weeks."
- Week options are offered for the week flag's week when it is the current week or later and
  over capacity.

## R7. Rebuild through the planner (FR-016)

- One `forJob('planner').complete` with the system prompt `planner/system` (012) and a new request
  `prompts/planner/replan.md`: today, the remaining weeks renumbered from 1 (week 1 = this week),
  the time left this week (R5 room with nothing staying), weekly minutes, practice days and rules,
  the plan's layers with summaries, items done so far, items missed, measured scores, the overlay
  roles (012's `toPlanRole`), the catalog.
- The answer is checked with 012's `checkAnswer` (weeks = remaining weeks) and enforced with
  `enforcePlan` given per-week capacities (new optional argument): week 1 = the time left this
  week, others = capacity. A refusal answers 502 `plan_rejected`; AI failures 502 `ai_failed`.
- Merge: past weeks unchanged except missed items marked skipped; weeks ≥ current keep their done
  and skipped items and get the new items (ids continue after the plan's highest id), themes from
  the answer; current-week items on a day before today get the first practice day ≥ today (or no
  day). Layers, anchors, targets unchanged; `note` and `generated_with` from the answer and job.
- The proposal is saved to `plans/main/proposal.yaml` (one at a time) with its basis; Apply reads
  it. A preview of another option does not remove it; a newer rebuild replaces it.

## R8. Basis, preview, apply and undo (FR-017–FR-021)

- Basis: 16 hex of SHA-256 over JSON `[plan file, item states, today]` after reconcile and roll.
- Preview = `diffOf(before, after, notes, ctx)`: dropped (in before, gone or newly skipped in
  after), kept must-do (from notes), moved (week differs; day-only changes are not listed), added
  (in after only); weeks ≥ current with planned/available before and after; per readiness target
  the to-do minutes of open items with its category counting toward its layer (and its round or
  none) before and after, flagging targets that drop to 0; warnings (still doesn't fit, over-full
  weeks, floor not kept).
- Apply (deterministic options): recompute with the same input; refuse 409 `stale` when the basis
  differs. Rebuild: read the proposal file; refuse `stale` when its basis differs, 404 `not_found`
  without one. Then write the plan with a new `generated` stamp and append one `re-plan` line:
  `before: { plan: previous }`, `after: { generated }`, `details: [...]` (one per change),
  summary "Re-plan: Trim to essentials (5 dropped, 1 moved)", reason = the option's summary.
- Undo: 012's rule (after must match: the stamp) restores `before.plan`; for `re-plan` lines items
  marked `done` by hand in the current plan stay done in the restored plan.
- Reuse for 015: `Proposal = { option, label, basis, plan, notes, warnings }`, `diffOf` and
  `applyProposal` are independent of how the proposal was made; the web `PlanDiff` component takes
  a `ReplanPreview`.

## R9. Fixtures and E2E

- Unit fixtures: `plan/testing.ts` gains `behindPlan()` builders with a fixed clock.
- E2E: `e2e/plan.spec.ts` gains a third serial test that writes a behind plan relative to today
  (start = the Monday a week before this week; the role from the journey with its onsite anchor),
  then Today banner → Re-plan → Trim preview → Apply → plan → Undo.
- Screenshots: a second screenshot project (`behind`, after the main one) shifts the fixture
  plan's start a week back, then captures Today with the banner and the catch-up screen.
