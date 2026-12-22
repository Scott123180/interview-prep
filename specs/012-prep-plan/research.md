# Research: Prep plan

## R1. Where the plan lives

- Decision: one plan per library, `plans/main/` with `intake.yaml`, `plan.yaml`, `changes.jsonl`.
- Rationale: the wireframe layout names `plans/<slug>/`; v1 has one active plan, and a fixed slug
  keeps links and the Prep tab simple. Several plans can be added later by slug without a format
  change.
- Alternatives: slug per build date (history of plans) — Undo of a revision already keeps the
  previous plan in the change log.

## R2. Planner request and answer

- Decision: one call `forJob('planner').complete({ promptId: 'planner/system', system, prompt,
  schema, timeoutMs: 300_000 })`. The prompt (`planner/plan`) holds: today and the weeks with
  their dates, weekly minutes, practice days, rules, tracks and target levels, level today,
  current role, self-ratings, recent graded scores per category (mean of the latest three, with
  counts), notes, each included role (slug, company, title, level, stage, rounds with dates and
  plan week, confirmed themes), the categories and subcategories, the collections (id, name) and
  up to 150 bank questions (id, title, category) in bank order.
- Answer: `note`, `foundation` (summary), `overlays: [{ role, summary }]`, `weeks: [{ week,
  theme, items }]`, `readiness: [{ layer, round, category, target }]`. Optional values are
  `null` rather than missing so the JSON schema stays strict for both CLIs.
- Weeks are numbers, never dates, so answers (and the fake scripts) do not depend on the clock.

## R3. Checking the answer

- Items whose `layer` is not `foundation` or an included role are dropped (counted).
- `also` keeps only plan layers other than the item's own, without duplicates.
- `question` not in the bank → cleared; a kept question sets `category` from the question when
  the answer gave none or a different one (the question wins). `category` not in the taxonomy →
  cleared. `collection` not in the library → cleared. `round` not a round of the item's role (or
  set on a foundation item) → cleared.
- Weeks outside 1..N are dropped; duplicate week numbers are merged in order.
- Readiness targets: layer must be in the plan, category in the taxonomy; unknown round cleared;
  duplicates (same layer, round, category) keep the first. Target rounded to one decimal.
- Ids `i1`, `i2`, … in order.

## R4. Enforcement: repair or reject

Per week, in this order (all pure, all listed in the log entry's `trimmed` list):

1. **Practice days**: an item on a non-practice day moves to the nearest practice day of the same
   week (distance 1 later, 1 earlier, 2 later, …).
2. **Mocks per week**: mocks beyond `max_mocks_per_week` are dropped from the end of the week.
3. **Foundation floor**: while foundation minutes < floor% × week minutes and an overlay item
   remains, drop the last overlay-only item (an item counts toward the foundation when its layer
   is `foundation` or `also` includes it: shared items count for every layer).
4. **Capacity**: while week minutes > weekly minutes, drop the last item whose removal keeps the
   floor (overlay items always do; a foundation item does when F − m ≥ floor × (T − m)); if none
   qualifies, drop the last item.

Refuse the whole draft (502 `plan_rejected`, nothing but the intake saved) when a week has overlay
minutes and zero foundation minutes before step 3, or when no item is left in the plan. The
message names the week: "The planner's draft left week 2 without foundation time. Try again."

- Alternatives: moving trimmed items to later weeks (cascades, and "nearest hard date wins"
  makes later weeks a worse place for them); adding synthetic foundation items (invents content
  the planner did not choose).

## R5. Change log, patches and undo

- Lines: `{ id: "p<n>", at, source, summary, reason?, before, after, trimmed? }` and undo lines
  `{ id, at, undo }`. Sources: `generation`, `revision`, `rules`, `auto-adjust` (spec FR-024; a
  rule edit gets its own source so the list can say so).
- Patch shape: `{ plan?: PlanFile | null, generated?: iso, rules?: Rules, items?: [{ id, week, day
  }] }`.
  - generation: before `{ plan: null }`, after `{ generated }`.
  - revision: before `{ plan: <previous plan> }`, after `{ generated }`.
  - rules: before `{ rules, items }`, after `{ rules, items }` (items = the moved ones).
  - auto-adjust: before `{ items }`, after `{ items }`, plus `round: { layer, name, from, to }`
    for the summary.
- Undo: refused 409 `already_undone` when an undo line names it, 409 `overtaken` when the current
  plan does not match `after` (stamp differs, rules differ, or an item is not where `after` says).
  Then `before` is applied: `plan` replaces the file (null deletes it); `rules` replace the rules;
  `items` move back (appended to the week). The undo line is appended.
- Undoing an auto-adjust keeps the anchors at the new date, so items do not move again.

## R6. Auto-adjust on read

- The plan's overlay layers keep `rounds: [{ name, date }]`, the dated rounds of the role at build
  time. Every read and write first loads each overlay's role (`roles.get`), and for each anchor
  whose role round (same name) has another date, shifts keyed items by `weekOf(new) −
  weekOf(old)`, clamped to 1..N; anchors are set to the current dates (rounds without a date or
  removed are left as they are). Shifts happen only when at least one item moves; one
  `auto-adjust` line per round, summary "Northwind Robotics's Onsite moved from Jan 14 to Jan 21:
  2 items moved 1 week later.", reason "Items follow their round's date.".
- A role that cannot be read is skipped. No AI call.

## R7. Done from sessions

- `history.facts()` gives per valid session: id, local start day, status, type, question ids,
  role, round, `answered` (at least one "You" entry) and `score` (mean of the report's dimension
  scores, null without a ready report).
- A fact matches an item when: the item kind is `mock` or `drill`; the item has no hand state;
  the session is not active, `answered`; its day falls in the item's week; the item's question
  is in its questions, or (no question) its type is the item's category; for an overlay item its
  role is the item's layer. Items without question and category never match.
- Sessions are considered oldest first; each completes the first matching to-do item (plan
  order), at most one.

## R8. Readiness

- For a target `{ layer, round, category, target }`: graded facts (score not null) of type
  `category`; for an overlay, role = layer; if `round` is set and some of them have that round,
  only those. Take the latest three by start; `mean` = average of their scores, one decimal.
- Label: no session → `not-measured` "Not measured yet"; mean ≥ target → `on-track` "On track";
  mean ≥ target − 0.5 → `almost` "Almost there"; else `needs-work` "Needs work".
- Number text: "3.4 of 3.5 target, from 2 graded sessions" (or "Target 3.5. No graded session
  yet.").

## R9. Fixtures

- The E2E library gets no plan: the journey starts from "No plan yet". The screenshot run also
  copies `e2e/fixtures/plan-library/` (a plan built Monday 2026-12-21 with Northwind and Kestrel
  overlays, an intake, and a change log), so the gate shows a full plan. Item states for the
  screenshot come from the fixture sessions and one hand mark.
- The fake planner answer (`e2e/fixtures/ai-script.yaml`, `planner/system`) names the role the
  journey adds (`heron-labs-senior-em`) and question `behavioral-led-incident` in week 1.
