# Feature Specification: Re-plan when behind schedule

**Feature Branch**: `014-replan`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 014-replan (roadmap M4): behind-schedule detection and the
four re-plan options with a preview. Screen `catch-up` (notes 1-4), plus the Today banner and the
plan's 'Fit to 5 h'. Detection is deterministic and documented (planned against done minutes of
past and current weeks, open items before an upcoming round; states on track, slightly behind,
behind, at risk; reasons in plain words). When only slightly behind, missed items roll forward
automatically and the change is logged with Undo (D-006). The catch-up screen offers the
wireframe's four options (Trim to essentials, Add time, Narrow focus, Pause for a week) mapped to
the roadmap's catch up / trim / push, plus Rebuild through the planner job; each shows a preview
of items added, removed and moved with reasons, hours per week and the effect on readiness
targets, and nothing changes until Apply. Apply is one What changed entry that one Undo reverts.
Over-capacity weeks offer the trim/move preview for that week. The preview and Apply part is
reusable for the coach's plan proposals (015)."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: The wireframe shows four option cards but the roadmap also asks for a planner rebuild; where
  does Rebuild go? → A: Below the four cards as a secondary option "Rebuild the remaining weeks"
  with its own "Ask the planner" button; the four wireframe cards and labels stay as drawn
  (Add time = catch up, Trim to essentials = trim, Narrow focus = push by setting a role aside,
  Pause for a week = push by moving soft dates and the plan's end a week).
- Q: Should Apply log one What changed entry per changed item, or one entry for the whole re-plan?
  → A: One entry per re-plan (wireframe note 4) whose detail lines list every change, so one Undo
  reverts all of it.
- Q: Is "Talk it through" (coach chat) shown before 015 exists? → A: No; it is left out until 015
  adds coach chat, so Apply is the only action besides choosing an option.
- Q: Does a week planned over capacity count as being behind? → A: No. It keeps its week flag,
  which now offers "Fit to <hours>" to the same screen scoped to that week; being behind counts
  missed time and rounds at risk only.
- Q: Are the options offered when the person is on track? → A: Yes. The screen then says "You're
  on track." and still offers the options (a planned holiday can use Pause); Today shows no banner.

## User Scenarios & Testing *(mandatory)*

The person follows a layered prep plan (012) with a few hours a week. Life gets in the way: a
busy week, a sick day, an interview that moved. The app notices calmly, fixes small slips on its
own (and says so), and for bigger ones offers a short list of ways forward, each previewed in
full, so the plan never becomes a pile of overdue items.

### User Story 1 - See that I am behind, and why (Priority: P1)

Today and the plan screen tell me whether I am on track, slightly behind, behind, or at risk for
an upcoming interview, with the facts behind it in one or two plain sentences. When I am behind or
at risk, Today shows a calm banner with a "Re-plan" link.

**Why this priority**: Without detection there is nothing to re-plan; the banner is the entry
point of the whole feature.

**Independent Test**: With a fixture plan, sessions and a fixed clock, the state and its reasons
are computed for each threshold; Today shows the banner only when behind or at risk.

**Acceptance Scenarios**:

1. **Given** a plan where every item due before today is done or skipped, **When** I open Today,
   **Then** no banner shows and the plan screen says "On track".
2. **Given** missed items worth more than a quarter of my weekly time, **When** I open Today,
   **Then** a banner says how many items and hours I am behind and links to the re-plan screen.
3. **Given** a role round within 14 days with to-do items before it that no longer fit the time
   left, or one of them missed, **When** I open Today, **Then** the banner names the round, the
   days left and the open items ("Larkspur's Onsite is in 9 days with 3 items open").
4. **Given** a conditional item or a "research later" item that was not done, **When** the state
   is computed, **Then** it does not count as missed.

### User Story 2 - Small slips fix themselves, visibly (Priority: P1)

When I have missed only a little (a quarter of my weekly time or less), the missed items move
forward into days and weeks that still have room, without asking, and What changed shows the move
with an Undo.

**Why this priority**: D-006 decides that small changes apply automatically; most slips are small.

**Independent Test**: A fixture plan with one missed 30-minute drill and room this week: reading
the plan moves it to this week's next practice day, logs one auto-adjust entry, and Undo puts it
back without it moving again.

**Acceptance Scenarios**:

1. **Given** a missed 30-minute drill and room this week, **When** I open the plan, **Then** the
   drill sits on this week's next practice day and What changed has "Moved 1 missed item forward"
   with Undo.
2. **Given** that move was undone, **When** I open the plan again, **Then** the item stays where
   Undo put it (an item rolls forward at most once).
3. **Given** a missed item of a role whose round is before any week with room, **When** the roll
   runs, **Then** that item does not move (it never lands on or after its round's date).
4. **Given** I am behind (more than a quarter of the week missed), **When** I open the plan,
   **Then** nothing moves on its own; the re-plan options are offered instead.

### User Story 3 - Choose a way forward with a full preview, then apply (Priority: P1)

On the re-plan screen I see the facts, four options with a one-line summary each (Trim to
essentials, recommended; Add time; Narrow focus; Pause for a week), and a preview of the selected
option: every item dropped, kept as must-do, moved or added, each with its reason, the hours per
week before and after, and the practice left toward each readiness target. Apply changes the plan
and writes one entry to What changed; one Undo reverts all of it.

**Why this priority**: This is the screen the roadmap row names.

**Independent Test**: For a behind fixture plan each option's proposal is computed and checked;
the E2E journey previews Trim, applies it, sees the plan updated and undoes it.

**Acceptance Scenarios**:

1. **Given** I am behind, **When** I open the re-plan screen, **Then** Trim to essentials is
   selected and marked "coach recommends", and its preview lists what is dropped, kept and moved.
2. **Given** a preview, **When** I press Apply, **Then** the plan shows the result, What changed
   has one "Re-plan" entry listing each change, and nothing else changed.
3. **Given** an applied re-plan, **When** I press its Undo, **Then** the plan is as before the
   re-plan (items I marked done since stay done).
4. **Given** the plan changed after I opened the preview (a session marked an item done, a round
   moved), **When** I press Apply, **Then** nothing changes and I am asked to look at the new
   preview.
5. **Given** I choose Add time, **When** I set at most 3 extra hours a week for 2 weeks, **Then**
   the preview uses the smallest half-hour step that fits everything (or the maximum, listing what
   still does not fit) and shows the new available hours for those weeks.
6. **Given** I choose Narrow focus, **When** I pick the role to set aside, **Then** its items are
   dropped except those due before its round in the next 14 days, and the freed time takes missed
   items of the other layers.
7. **Given** I choose Pause for a week, **When** I preview it, **Then** every item not tied to a
   hard date moves one week later, the plan grows by one week (up to 12), and items tied to an
   interview stay put.

### User Story 4 - Rebuild the rest of the plan with the planner (Priority: P2)

As a secondary option I can ask the planner to rebuild the remaining weeks from my progress so
far. The answer is checked against the same plan rules as a new plan; I see it as a preview and
apply it like the other options.

**Why this priority**: The roadmap asks for it, but the four deterministic options cover most
cases without an AI call.

**Independent Test**: With the fake provider, a rebuild answer is checked, repaired (an item on a
non-practice day moves, an over-capacity week is trimmed) or refused (a week without foundation
time) and previewed; no plan change happens before Apply.

**Acceptance Scenarios**:

1. **Given** I select "Rebuild the remaining weeks", **When** I press "Ask the planner", **Then**
   one planner call is made, and the preview shows the new items with their reasons.
2. **Given** the planner's answer breaks the rules, **When** it is checked, **Then** the repairs
   are listed in the preview, or the draft is refused with a plain message and the plan is untouched.
3. **Given** the planner fails, **When** the call ends, **Then** the failure's plain message shows
   with "Try again" and nothing changes.

### User Story 5 - Fit an over-full week to my time (Priority: P2)

On the plan screen an over-capacity week offers "Fit to 5 h". It opens the re-plan screen for
that week with two options: trim that week to its essentials, or move its lowest-value items to
later weeks with room. Each has the same preview and Apply.

**Why this priority**: Replaces 012's placeholder; a smaller variant of the same flow.

**Independent Test**: A fixture week 1 h over capacity: trim drops the lowest-value items until it
fits; move places them in the next weeks with room.

**Acceptance Scenarios**:

1. **Given** week 3 is over capacity, **When** I look at the plan, **Then** its flag offers a
   "Fit to 5 h" link to the re-plan screen for week 3, and 012's placeholder note is gone.
2. **Given** the week view, **When** I preview "Move to later weeks", **Then** the overflow items
   move to the first later weeks with room and before their rounds; items with no room stay and
   are listed.

### Edge Cases

- No library or no plan: the re-plan screen says so with a link to Getting started; Today shows
  no banner.
- The plan has ended, or today is before it starts: the state is "on track" with no reasons; the
  re-plan screen explains that there is nothing left to re-plan.
- Every remaining item is a must-do: Trim drops nothing, says so, and still keeps the floor.
- A week over capacity even after Trim because of must-do items: the preview warns; Apply is
  allowed.
- Only foundation in the plan: Narrow focus is unavailable ("No role to set aside").
- The plan already has 12 weeks: Pause keeps 12 weeks; the last week's soft items stay in it.
- An item done by a session is never moved, dropped or rolled.
- The current week has no practice day left: rolled and re-planned items go to later weeks.
- A hand-edited plan file that does not load: no state, no banner, no options (012's file issue
  shows).
- Two options applied in a row: each is its own entry; undoing the older one is refused while the
  newer one stands (012's overtaken rule).

## Requirements *(mandatory)*

### Functional Requirements

**Detection**

- **FR-001**: The system MUST compute a schedule state for the plan on every read, from the plan,
  today's date and the item states (done by hand, by session, skipped, to do); no AI is involved.
- **FR-002**: An item MUST count as *missed* when it is to do, has no condition, is not "research
  later", and its due day is before today. Its due day is its weekday in its week, or the week's
  last day when it has none.
- **FR-003**: The system MUST watch every dated round of a plan overlay from today to 14 days
  ahead. A watched round is *at risk* when one of its open items is missed, or when its open items'
  minutes exceed the time left before it (practice days from today to the day before the round ×
  weekly minutes ÷ practice days a week). Open items are the overlay's to-do items (keyed to that
  round or to no round) due on or before the round.
- **FR-004**: The state MUST be *at risk* when any watched round is at risk; else *behind* when
  missed minutes exceed 25% of the weekly minutes; else *slightly behind* when any item is missed;
  else *on track*.
- **FR-005**: The state MUST come with plain reasons: missed items, hours and the weeks they span
  ("4 items missed (3.5 h) over 2 weeks"), each round at risk with days left and open items
  ("Larkspur Systems's Onsite is in 9 days with 3 items open"), and the next rounds for context.
- **FR-006**: Today MUST show a banner when the state is behind or at risk: the main fact, the
  line "No problem — the coach has a lighter version ready.", and a "Re-plan" link to the re-plan
  screen. The plan screen MUST show the state and its reasons, with the link when behind or at risk.

**Automatic roll forward**

- **FR-007**: When missed minutes are more than zero and at most 25% of the weekly minutes, the
  system MUST move each missed item that has not been rolled before to the first place with room:
  this week on the first practice day from today, else a later week on its own weekday; always
  before its deadline (the date of the round it is keyed to, or of its overlay's next round when it
  was first due before that round); within the week's available minutes and the mock
  limit. Items without room stay.
- **FR-008**: The roll MUST be logged as one auto-adjust entry in What changed ("Moved 2 missed
  items forward: …") that Undo reverts; a rolled item is marked so it never rolls again, Undo
  included.

**Re-plan options**

- **FR-009**: The re-plan screen MUST show the state and reasons (title "You're a bit behind.
  Let's re-plan." when slightly behind, behind or at risk; "You're on track." otherwise, with the
  options still offered), then the options Trim to
  essentials (marked "coach recommends"), Add time, Narrow focus and Pause for a week, each with a
  one-line summary of its effect, then "Rebuild the remaining weeks" as a secondary option. The
  selected option's preview shows below; Trim is selected first.
- **FR-010**: Items MUST be valued by a documented score: kind (mock 3, drill 2, story 2, review
  1, research later 0), +3 when its deadline (FR-007) is in the next 14 days (+1 within 28),
  readiness of its category in its layers (needs work +2, almost +1, not measured +1, on track
  −1), +1 when shared with another layer; ties keep plan order. *Must-do* items are the to-do
  items of the layer(s) with the nearest upcoming dated round, due on or before it (or shared
  with that layer).
- **FR-011**: Trim to essentials MUST place open work (missed items and to-do items from this week
  on) must-do first, then by value: in its own week (missed items: this week) or the next week with
  room before its round; what has no room is dropped. It then drops the lowest-value non-must-do
  overlay items of any week whose foundation share is below the floor. The weekly time is unchanged.
- **FR-012**: Add time MUST take a maximum of extra hours a week (0.5 to 20, default 2) and a
  number of weeks (1 to the weeks left, default 2) from this week, and add the smallest half-hour
  step up to the maximum that places all open work; otherwise the maximum, listing what still does
  not fit (it stays where it is). Nothing is dropped.
- **FR-013**: Narrow focus MUST take a role of the plan to set aside (default: the overlay whose
  next dated round is furthest away or undated); its open items are dropped except those due on or
  before its next round when that round is within 14 days; the other open work is then placed as
  in Add time without extra time.
- **FR-014**: Pause for a week MUST move every open item not tied to a hard date one week later
  (missed ones to next week) and add a week to the plan (at most 12); items keyed to a round, or
  whose move would put them on or after their overlay's next round, stay (missed ones move to this
  week's next practice day). Capacity is not enforced; over-full weeks are flagged in the preview.
- **FR-015**: Dropping a missed item MUST mark it skipped in its week; dropping an item of this
  week or later MUST remove it from the plan. Items done or skipped are never moved or dropped.
- **FR-016**: Rebuild MUST make one planner call with the remaining weeks, the time left this
  week, the items done, the items missed and the measured scores; its answer goes through 012's
  answer check and rule enforcement (practice days, mock limit, foundation floor, capacity, refusal
  of a week without foundation time). It replaces the to-do items of this week and later weeks;
  missed items are marked skipped; layers, rounds and readiness targets stay. A refused or failed
  call changes nothing.

**Preview and apply**

- **FR-017**: Each preview MUST list every change: dropped (−), kept must-do (=), moved (→ with
  from and to week), added (+), each with a reason; the planned and available hours of each week
  from this week on, before and after; and for each readiness target the to-do minutes toward it
  before and after, flagging a target left with no practice.
- **FR-018**: Nothing in the plan MUST change until Apply (constitution VI); previews make no
  writes except that a rebuild proposal is kept until it is applied or replaced.
- **FR-019**: Apply MUST be refused, with nothing changed, when the plan differs from the one the
  preview was made from ("Your plan changed since this preview. Look at the new preview before you
  apply.").
- **FR-020**: Apply MUST write the plan and one What changed entry (source "Re-plan") whose summary
  names the option and counts, and whose details list each change; one Undo of that entry restores
  the plan as it was before, keeping items marked done since.
- **FR-021**: The preview and apply part MUST accept any proposed plan with its reasons so that
  coach proposals (015) can use the same preview and Apply.

**Fit a week**

- **FR-022**: Each over-capacity week of this week or later MUST offer "Fit to <hours>" linking to
  the re-plan screen for that week, replacing 012's placeholder note.
- **FR-023**: For one week, the screen MUST offer "Trim to essentials" (keep that week's to-do
  items by value until they fit, drop the rest; must-do never dropped; floor kept) and "Move to
  later weeks" (the lowest-value overflow items move to the first later weeks with room before
  their rounds; the rest stay), with the same preview and Apply.

**General**

- **FR-024**: Screens MUST be keyboard and screen-reader accessible, have one primary action
  (Apply), and work at 360 px width.
- **FR-025**: The rebuild option MUST name the planner (provider, model, effort) and say what is
  sent: the plan's remaining weeks, your progress, scores and the included roles' details.

### Key Entities

- **Schedule state**: state (on track, slightly behind, behind, at risk), missed items and
  minutes, weeks spanned, watched rounds with open items and minutes, reasons.
- **Re-plan option**: id, label, summary, whether recommended or available, its parameters
  (extra hours and weeks; role; week).
- **Proposal**: the plan as it would be, the plan it was made from (a fingerprint), the option,
  and a reason per changed item.
- **Plan diff**: dropped, kept, moved and added items with reasons; hours per week before and
  after; readiness target practice before and after; warnings.
- **Plan file additions**: per week, optional extra minutes (Add time); per item, a mark that it
  was rolled forward once.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every fixture case (on track, slightly behind, behind, at risk, conditional
  items, ended plan) the computed state and reasons match the documented thresholds exactly.
- **SC-002**: A small slip is absorbed with no action from the person, and the move can be undone
  in one press.
- **SC-003**: From the Today banner, a person can preview and apply a re-plan in at most three
  presses, and undo it in one.
- **SC-004**: No plan change happens without Apply other than the logged roll forward (verified
  by tests that compare the plan file before and after every preview).
- **SC-005**: Every applied re-plan keeps the plan rules (practice days, mock limit, foundation
  floor), except where a preview warned otherwise.
- **SC-006**: The full test suite stays under 300 seconds.

## Assumptions

- Thresholds: "slightly behind" is up to 25% of the weekly minutes missed; rounds are watched 14
  days ahead (the same horizon as 013's Coming up). These are constants that can be tuned later.
- Over-capacity is handled by the week's "Fit" link rather than counted as being behind; both lead
  to the same screen, as wireframe note 1 asks.
- Hard dates are the role rounds the plan is keyed to; the app never moves them. Pause moves the
  plan's end by a week; it is the "move the target date" of the roadmap.
- "Talk it through" (coach chat) arrives in 015; until then the screen has no such button.
- Re-plans use the plan's current rules and weekly minutes; Add time stores extra minutes per week
  instead of changing the weekly minutes.
