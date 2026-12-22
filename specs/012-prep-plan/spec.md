# Feature Specification: Prep plan

**Feature Branch**: `012-prep-plan`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 012-prep-plan (roadmap M4, first feature): Getting started
intake, plan generation (foundation plus role overlays), plan screen with capacity, layer filter,
the 'what changed' log with undo, plan rules. Screens: `plan-intake` (notes 1-9) and `plan` (notes
1-7). Settled: small plan changes apply automatically with a log entry and big ones are proposed;
the foundation keeps at least 25% of plan time (D-006); readiness is a label with the number on
hover (D-007); the inbox change log is shown in the plan's What changed (D-132); the role Prep
tab's readiness placeholder is replaced (D-156). The intake (tracks and target levels, weekly
hours and days, a horizon, roles to include, self-ratings per category, notes) is saved as a
readable file and re-running it revises the plan. One structured call of the `planner` job builds
a foundation layer and one overlay per included role, with weekly items (minutes, kind, reason)
and readiness targets; capacity and the 25% floor are enforced in code. The plan screen shows the
weeks, capacity, a layer filter, item states (done automatically from matching sessions), links
to Practice, readiness by role and round, a What changed log with Undo and the plan rules.
Auto-adjust shifts a role's items when a round date moves. Behind-schedule re-planning (014),
Today and the coach's pick (013) and coach chat (015) are out of scope."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Does building a plan save it at once (with Undo), or keep a draft that must be accepted
  first? → A: Save at once as a logged, undoable change; the Your plan step shows the draft summary
  with "Open my plan" instead of the wireframe's "Accept plan" (Undo replaces Accept, so no
  separate draft state exists). "Change it with the coach" waits for coach chat (015).
- Q: Do the wireframe's Baseline step and "Timing" chips stay in the intake? → A: No separate
  Baseline step (the planner may schedule a baseline mock as a foundation item, and graded
  sessions replace self-ratings in readiness); "Timing" becomes the plan horizon (1-12 weeks or an
  end date), which the planner needs.
- Q: Are inbox changes moved into the plan's change log, shown merged, or kept on the Inbox only?
  → A: Shown merged in What changed, read from `inbox/changes.jsonl` where it is; both files stay
  where they are, the Inbox screen keeps its own list, and Undo of an inbox entry uses the inbox's
  undo.
- Q: When does auto-adjust notice a moved round date: at the moment the role is written, or when
  the plan is next read? → A: When the plan is next read (and before any plan write), comparing the
  round dates the plan remembers with the role files; this covers role edits, inbox changes and
  hand edits alike without coupling the roles module to the plan.
- Q: Are hand-marked item states (done, skipped, to-do) logged in What changed? → A: No. They are
  the person's own direct actions and are reversed the same way; the log holds changes the app
  makes (generation, revision, rule edits, auto-adjust) and inbox changes.

## User Scenarios & Testing *(mandatory)*

The person is preparing for interviews, often for several roles at once, with a few hours a week.
Until now they picked every mock themselves. This feature gives them a coach-built plan: they say
where they are headed, how much time they have and which roles matter, and get a week-by-week plan
in layers. The foundation (stories, fundamentals, delivery at their target levels) is always on;
each role adds an overlay keyed to its rounds and dates. The plan never asks for more time than
they have, shows what is done, says how ready they are per role and round, and explains every
change it makes on its own, with Undo.

### User Story 1 - Build a plan from a short intake (Priority: P1)

From Prep plan (empty) the person opens "Getting started". Step 1 (Direction): they pick the
tracks they are headed for (engineering manager, individual contributor, or both), one target
level per chosen track on the app's scale, how long the plan runs (a number of weeks or until a
date), and which of their active roles to include (none is fine: they get the foundation plan).
Step 2 (About you): their level today and current role (optional), weekly hours and the days they
can practice, and optional notes or résumé, with a line saying these are sent to the planner's
AI provider. Step 3 (Self-check): confidence 1-5 per interview category, a starting guess. Step 4
(Your plan): "Build my plan" sends the intake to the planner; while it works the screen says so.
The plan is saved at once (undoable); the draft summary shows the foundation line and one line per
role overlay and the weekly hours, with "Open my plan" as the primary action.

**Why this priority**: Without a plan there is nothing else in this feature.

**Independent Test**: With the fake planner and one active role, fill the intake, build the plan
and check the intake file and the plan file are written, the summary names the foundation and the
role, and the plan screen shows the weeks.

**Acceptance Scenarios**:

1. **Given** no plan, **When** the person opens Prep plan, **Then** they see that there is no plan
   yet and a primary "Get started" action that opens the intake.
2. **Given** the intake with both tracks, Senior EM and Staff as targets, 5 hours a week on Mon,
   Wed, Thu and Sat, 4 weeks and one role included, **When** they build the plan, **Then** the
   intake is saved as a readable file and the plan has 4 weeks, a foundation layer and one overlay
   for that role.
3. **Given** a step with a required choice missing (no track, no target level for a chosen track,
   no day, hours outside 1-40), **When** they press Next, **Then** they stay on the step and the
   problem is named next to the field.
4. **Given** the planner fails (not signed in, timeout, unusable answer), **When** they build,
   **Then** a plain message says what failed with "Try again", the intake is kept and any existing
   plan is unchanged.
5. **Given** an existing plan, **When** they open Getting started again, **Then** every step is
   prefilled from the saved intake and building replaces the plan as one logged, undoable
   revision.

---

### User Story 2 - A plan that fits the time and keeps the foundation (Priority: P1)

Whatever the planner proposes, the saved plan never schedules a week above the weekly hours, keeps
the foundation at or above the floor (at least 25% of each week's planned time), never places an
item on a day the rules exclude and never exceeds the rule's mocks per week. Items the planner
names that do not exist (unknown question, collection, category or round) lose that reference;
items for a role that was not included are dropped. Anything removed to fit is listed in the
generation's log entry so the person can see what the planner wanted.

**Why this priority**: A plan that asks for more than the person has, or drops the foundation, is
the failure the wireframe's capacity and rules exist to prevent.

**Independent Test**: Script the fake planner to return a week over capacity and a week below the
foundation floor; check the saved plan fits both rules and the log entry lists what was trimmed.

**Acceptance Scenarios**:

1. **Given** a planner week of 6.5 hours for 5 available, **When** the plan is saved, **Then** that
   week holds at most 5 hours and the log entry names each item left out.
2. **Given** a planner week with 10% foundation time, **When** the plan is saved, **Then** overlay
   items are trimmed from the end of the week until foundation time is at least 25% of what
   remains.
3. **Given** a planner week with overlay items and no foundation item at all, **When** the plan is
   checked, **Then** the whole draft is refused with a plain message ("The planner's draft left
   week 2 without foundation time. Try again.") and nothing is saved.
4. **Given** an item on a day outside the practice days, **When** the plan is saved, **Then** it
   moves to the nearest practice day in the same week.

---

### User Story 3 - Follow the plan week by week (Priority: P1)

The plan screen shows the layers with their share of the plan's time (foundation always on, one
card per role overlay with its next date), then each week with its dates, theme, capacity bar
("4.5 h planned / 5 h available") and items. Each item shows its layer tag (and "also counts" when
it is shared), title, minutes, day, kind and the reason it is there. The current week is marked.
An item with a question or category links to Practice, prefilled with that question or type, and
the role and round for overlay items. When a session matching the item is finished in that week,
the item shows as done with a link to the session; other items can be marked done or skipped by
hand and set back to to-do.

**Why this priority**: The plan is only useful if the person can act on it and see progress.

**Independent Test**: With a saved plan whose current-week item names a question for a role,
finish a session for that role and question; the item shows done with a session link.

**Acceptance Scenarios**:

1. **Given** a plan, **When** the screen opens, **Then** every week shows planned versus available
   time, and a week over capacity is marked as over with how much and a note that fitting it comes
   with re-planning.
2. **Given** a to-do item for Northwind with a question, **When** the person follows its Practice
   link, **Then** Practice opens with that question, Northwind and the item's round preselected.
3. **Given** a finished session in week 1 for Northwind with the item's question, **When** the
   plan opens, **Then** the item shows "Done" with a link to that session and cannot be set back
   by hand while the session exists.
4. **Given** a to-do item with no matching session, **When** the person marks it done, skipped or
   back to to-do, **Then** the state is saved in the plan file and shown at once.

---

### User Story 4 - Filter by layer (Priority: P2)

A "Show" control offers All, Foundation and one choice per role overlay. Choosing one shows only
the items that count toward that layer (shared items show in every layer they count toward) and
the capacity line still reflects the whole week. The choice is kept in the address so it can be
linked to.

**Independent Test**: With a plan holding foundation and two overlays, choose one role and check
only its items (and shared items) are listed.

**Acceptance Scenarios**:

1. **Given** the plan, **When** the person chooses "Northwind", **Then** only items counting toward
   Northwind are listed and the address carries the choice.
2. **Given** a week with no item in the chosen layer, **When** filtered, **Then** the week says
   "Nothing for this layer this week."

---

### User Story 5 - See what changed and undo it (Priority: P1)

Every change the app makes to the plan without being asked item by item (a generation, a revision
from the intake, a rule edit, an automatic adjustment) is one line in the plan's change log with
its date, source, reason and what it changed. The plan screen lists the changes newest first, the
newest one also shown as the coach note at the top. Changes applied from the inbox (feature 010)
are listed in the same view, marked as from the inbox. Each change has Undo; undoing restores the
plan (or the role, for inbox changes) to what it was before that change and logs the undo.

**Why this priority**: Constitution VI: nothing the app changes on its own may be silent or
irreversible.

**Independent Test**: Revise a plan from the intake, then undo the revision: the previous plan is
back and the log shows both lines.

**Acceptance Scenarios**:

1. **Given** a revision replaced the plan, **When** the person undoes it, **Then** the previous plan
   is restored, the entry shows "Undone" and no Undo, and an undo line is appended to the log.
2. **Given** the first generation, **When** it is undone, **Then** the plan is removed (the intake
   stays) and Prep plan shows "No plan yet".
3. **Given** a change that a later change depends on (the items it moved were moved again), **When**
   the person undoes the earlier one, **Then** it is refused with a message asking to undo the later
   one first, and nothing changes.
4. **Given** an inbox change in the merged list, **When** the person undoes it, **Then** the inbox's
   own undo runs and both logs stay in their own files.

---

### User Story 6 - Readiness by role and round (Priority: P2)

The plan holds a readiness target per layer and round (a score on the 1-5 rubric scale for an
interview category). The plan screen and the role's Prep tab show readiness as labels: "Not
measured yet", "Needs work", "Almost there", "On track". Hovering or pressing a label shows the
number ("3.4 of 4.0 target, from 2 graded sessions"). The role's Prep tab replaces its
placeholder with that role's readiness and its overlay items for this week and next, with a link
to the plan filtered to the role.

**Independent Test**: With a plan target of 3.5 for Northwind behavioral and one graded Northwind
behavioral session scoring 3.7, the label is "On track" and its number reads 3.7 of 3.5.

**Acceptance Scenarios**:

1. **Given** no graded session for the target's role and category, **Then** the label is "Not
   measured yet".
2. **Given** the latest graded sessions average at least the target, **Then** "On track"; within
   0.5 below, "Almost there"; lower, "Needs work".
3. **Given** a role not in the plan, **When** its Prep tab opens, **Then** it says the role is not
   in the plan and links to Getting started to add it; with no plan at all it links to Getting
   started.

---

### User Story 7 - Plan rules (Priority: P2)

The plan screen lists the rules: practice days, at most N mocks per week, foundation at least X%
of each week, and the fixed rules (nearest hard date gets time first; shared items count once for
every role). The person can edit the three editable rules. Saving applies them to the plan at once
where that is a small change (items on a day that is no longer a practice day move to the nearest
practice day in the same week) and flags the rest (a week now above the mocks limit or below the
floor) for re-planning. A rule edit is one logged, undoable change. The floor cannot be set below
25%.

**Independent Test**: Remove Saturday from the practice days; Saturday items move to the nearest
practice day, the change is logged and Undo restores both rule and items.

**Acceptance Scenarios**:

1. **Given** rules with Saturday, **When** Saturday is removed, **Then** Saturday items move to the
   nearest remaining practice day of their week and the log says how many moved.
2. **Given** a floor of 20 entered, **When** saved, **Then** it is refused: "Keep the foundation at
   25% or more."
3. **Given** max mocks lowered to 1 in a week with 2 mocks, **When** saved, **Then** the week is
   flagged "2 mocks planned; the rules allow 1" and no item is removed.

---

### User Story 8 - The plan follows a moved round (Priority: P2)

When a role's round date moves (the person edits the role, or applies an inbox suggestion), the
next time the plan is read the overlay items keyed to that round move by the same number of weeks,
within the plan's weeks, and one change line says so ("Northwind's Onsite moved from Jan 14 to Jan
21: 2 items moved one week later"). No AI is involved. Undo puts the items back and keeps the new
date as known, so they do not move again.

**Independent Test**: Change a round's date by one week on the role; reading the plan moves its
keyed items one week and logs one auto-adjust line; undo restores them.

**Acceptance Scenarios**:

1. **Given** items keyed to Northwind's Onsite in week 3, **When** the Onsite moves one week later,
   **Then** they appear in week 4 and one auto-adjust line is logged.
2. **Given** a move within the same week, **Then** no item moves and nothing is logged; the new date
   is remembered.
3. **Given** a move that would take items past the last week, **Then** they stay in the last week.
4. **Given** the shift makes a week exceed capacity, **Then** the shift still applies (it is small)
   and the week is flagged over capacity for re-planning.

### Edge Cases

- No library folder: Prep plan and Getting started say to choose a library folder in Settings;
  nothing is written.
- No active roles: the intake's roles step says the plan will be foundation-only and links to Roles.
- A role included in the intake is later archived, closed or deleted: its overlay stays readable,
  marked "This role is closed" or "Role not found", and its items still show.
- A role with no dated rounds: its overlay can still have items; its card says "No date yet".
- The plan, intake or change log file is hand-edited into an invalid state: the screen names the
  file and the field and offers Getting started; an invalid change-log line is skipped and reported
  by line number.
- The planner names a question that is not in the bank: the item keeps its title and category and
  loses the question.
- The planner returns no items at all, or every item is dropped: refused with a plain message.
- A session matches two items in the same week: it completes only the first one listed.
- The person's clock passes the plan's last week: the plan stays readable and says it has ended,
  with Getting started to plan the next weeks.
- Undo pressed twice (two tabs): the second is refused, "This change was already undone."
- Two plan writes at once (a status mark while a rule edit saves): writes go one at a time.

## Requirements *(mandatory)*

### Functional Requirements

**Intake**

- **FR-001**: Getting started MUST be a four-step stepper (Direction, About you, Self-check, Your
  plan) with Next and Back, keyboard reachable, keeping entered values when moving between steps.
- **FR-002**: Direction MUST collect one or both tracks, one target level per chosen track from the
  app's scale, the horizon (1-12 weeks, or an end date that gives 1-12 weeks), and any number of
  the active roles (not archived, not closed) to include.
- **FR-003**: About you MUST collect optional level today and current role (one line), weekly hours
  (1-40, in half hours), at least one practice day, and optional notes (up to 10,000 characters),
  and MUST state that the intake, included roles' details and recent scores are sent to the
  planner job's provider and model.
- **FR-004**: Self-check MUST offer a 1-5 confidence (or no answer) per interview category of the
  taxonomy.
- **FR-005**: The intake MUST be saved as a readable YAML file in the library before the planner
  runs, and MUST be validated when read, with problems naming the file and field.
- **FR-006**: Opening Getting started with a saved intake MUST prefill every step from it; roles no
  longer active are dropped from the prefill with a note.

**Generation**

- **FR-007**: Building MUST make exactly one structured call of the `planner` job, with prompts
  from prompt files, sending the intake, the included roles (company, title, level, stage, rounds
  with dates, confirmed themes), the plan's weeks with their dates, the rules, the interview
  categories and subcategories, the collections, a capped list of bank questions (id, title,
  category) and the person's recent graded scores per category.
- **FR-008**: The answer MUST be validated against a schema: per-layer summaries, a coach note,
  weeks with a theme and items (title, layer, layers it also counts toward, kind among mock, drill,
  review, story and research-later, minutes 5-240, optional day, category, question, collection,
  round and condition, and a reason), and readiness targets (layer, optional round, category,
  target 1-5).
- **FR-009**: After validation the app MUST check references: unknown question, collection,
  category or round references are cleared; items or targets for layers not in the plan are
  dropped; weeks outside the horizon are dropped; and each is counted.
- **FR-010**: The app MUST then enforce, per week and in this order: practice days (items move to
  the nearest practice day of the same week), max mocks per week (extra mocks from the end of the
  week are dropped), the foundation floor (overlay items dropped from the end until foundation
  time is at least the floor share of the week's time), and capacity (items dropped from the end,
  skipping foundation items whose removal would break the floor, until the week fits). Every
  dropped item MUST be listed in the generation's log entry.
- **FR-011**: The app MUST refuse the draft, saving nothing but the intake, when a week has overlay
  time but no foundation time, or when no item is left; the message names the reason and offers
  Try again.
- **FR-012**: The plan MUST be saved as one readable YAML file in the library, rewritten whole on
  each change, validated at load with errors naming the file and field; derived values (done from
  sessions, readiness, capacity, shares) MUST be computed on read, never stored.
- **FR-013**: A first plan MUST be logged with source `generation`; building again replaces the plan
  and MUST be logged with source `revision`, holding the previous plan so it can be undone. Item
  states marked by hand on items the new plan keeps unchanged are not carried over.
- **FR-014**: Planner failures MUST answer with the AI layer's plain message and change no plan.

**Plan screen**

- **FR-015**: Prep plan MUST show a title with a subtitle ("Foundation + 2 role overlays · 5 h a
  week"), the coach note (the newest change's reason), and a primary action to start the next
  to-do item of the current week (or "Get started" without a plan).
- **FR-016**: Layer cards MUST show the foundation and each overlay with its summary, its next
  dated round (or "No date yet") and its share of the plan's planned time, rounded to 5%.
- **FR-017**: Each week MUST show its number and dates, theme, planned versus available time and
  its items; the current week is marked; flagged weeks show their problems (over capacity by N,
  mocks above the limit, foundation below the floor) with a note that fitting the week comes with
  re-planning.
- **FR-018**: Each item MUST show layer tag, "also counts" tags, title, minutes, day, kind, reason,
  condition (when set) and its state, with a Practice link prefilled from its question or category
  and its role and round when it has one; kinds without a category or question have no link.
- **FR-019**: An item MUST show as done from a session when a session that started in the item's
  week, ended with at least one answer, matches its question (or, without a question, its
  category) and, for an overlay item, was practiced for that role; one session completes at most
  one item, first listed first; only mock and drill items match sessions.
- **FR-020**: The person MUST be able to mark items done, skipped or to-do by hand (not logged as
  a change); an item done from a session cannot be set back by hand.
- **FR-021**: The Show control MUST offer All, Foundation and each overlay, filter items to those
  counting toward the choice, and keep the choice in the address.
- **FR-022**: Readiness MUST be computed per target as the mean of the per-session mean dimension
  scores of the latest three graded sessions of the target's category (for an overlay: practiced
  for that role; for a round target: that round preferred when any exist), labelled against the
  target: none → "Not measured yet", mean ≥ target → "On track", ≥ target − 0.5 → "Almost there",
  else "Needs work"; the number, target and session count MUST be shown on hover and on press.
- **FR-023**: The role Prep tab MUST replace its readiness placeholder with the role's readiness
  labels and its overlay items for the current and next week (with their states and Practice
  links) and a link to the plan filtered to the role; a role not in the plan, or no plan, MUST say
  so with a link to Getting started.

**What changed**

- **FR-024**: The plan's change log MUST be an append-only line file next to the plan, one line per
  change with id, time, source (generation, revision, rules, auto-adjust), summary, reason, before
  and after; undo appends its own line naming the change.
- **FR-025**: The What changed list MUST merge the plan's changes and the inbox's applied changes
  (read from the inbox's own log, without moving or copying it), newest first, each with date,
  source tag, summary and Undo (or "Undone <date>").
- **FR-026**: Undoing a plan change MUST restore the values it changed only when they still hold
  what the change set; otherwise it MUST refuse with "A later change moved these items. Undo it
  first." Undoing an inbox change MUST use the inbox's own undo.
- **FR-027**: Undoing a generation removes the plan; undoing a revision restores the previous plan;
  undoing a rule edit restores the rules and the items it moved; undoing an auto-adjust restores
  the items it moved and keeps the new round date as known.

**Rules**

- **FR-028**: Plan rules MUST be stored in the plan file: practice days (from the intake), max mocks
  per week (1-7, default 3), foundation floor percent (25-75, default 25); fixed rules are shown as
  text.
- **FR-029**: Editing rules MUST validate them, apply day moves at once, flag (not fix) mocks and
  floor conflicts, and log one `rules` change with before and after.

**Auto-adjust**

- **FR-030**: The plan MUST remember the date of every round its overlays are keyed to; when the
  plan is read and a remembered date differs from the role's current date (both set), items keyed
  to that round MUST move by the difference in plan weeks, clamped to the plan's weeks, and one
  `auto-adjust` change MUST be logged; the new date is remembered either way. No AI call is made.
- **FR-031**: Automatic adjustments MUST NOT trim or drop items; resulting conflicts are flagged on
  the week for re-planning (feature 014).

**General**

- **FR-032**: Every screen MUST work by keyboard and screen reader, at 360 px wide, with one primary
  action, in light and dark themes.
- **FR-033**: Without a library folder, the plan screens MUST say so and link to Settings; writes
  are refused.

### Key Entities

- **Intake**: what the person told the coach: tracks, target level per track, horizon, practice
  days, weekly hours, level today, current role, roles to include, self-ratings per category,
  notes, when it was saved.
- **Plan**: start date (the Monday of the week it was built), weeks count, weekly capacity, rules,
  layers (foundation, plus one per role with the round dates it is keyed to and a summary), weeks
  (theme, items), readiness targets, coach note, the AI used and when.
- **Plan item**: id, title, layer, also-counts layers, kind, minutes, day, category, question,
  collection, round, condition, reason, hand-set state.
- **Change**: one line of the plan's log: id, time, source, summary, reason, before, after; or an
  undo line.
- **Readiness**: per target, the label, mean, target and number of sessions it is based on.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person goes from an empty Prep plan to a saved plan in under 3 minutes of their own
  input (plus the planner's run time).
- **SC-002**: 100% of saved plans have every week at or under the weekly hours and at or above the
  foundation floor, whatever the planner returned (verified with scripted over-capacity and
  under-floor answers).
- **SC-003**: Every automatic, revision, rule or inbox change appears in What changed within one
  screen load, and each can be undone in one press when no later change depends on it.
- **SC-004**: A finished session that matches a current-week item shows that item as done the next
  time the plan opens, with no manual step.
- **SC-005**: The full test suite stays under 5 minutes, headless.

## Assumptions

- One plan per library, kept in `plans/main/`; several named plans are not needed in v1.
- Weeks run Monday to Sunday; week 1 is the week the plan is built in.
- The planner job, its provider and model come from 005's settings; tests use the fake provider.
- Readiness uses only graded sessions (007 reports); ungraded sessions count toward done, not
  readiness.
- The baseline mock step of the wireframe is not a separate step: the planner may schedule a
  baseline mock as a foundation item, and graded sessions replace self-ratings in readiness.
- "Change it with the coach" waits for coach chat (015); Today and the coach's pick are 013;
  behind-schedule detection and "Fit to N h" re-planning are 014.
