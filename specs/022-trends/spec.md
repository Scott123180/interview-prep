# Feature Specification: Trends

**Feature Branch**: `022-trends`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Feature 022-trends (milestone M8, roadmap row: History Trends tab,
readiness model, delivery trends; screen history, Trends tab). History's Trends tab replaces the 008
placeholder (D-103) with: average score by type over the last 30 days (with the foundation readiness
label for that type when the plan has one), the three weakest rubric items with their change against
the 30 days before, and three delivery tiles from voice answers (fillers per minute, average answer
length with the 2-3 minute target, speaking pace). The readiness model builds on 012's readiness
(D-181) and 013's summary rule (D-200): readiness stays computed in one place, each readiness row
gains a trend (the latest three graded sessions against the up to three before them), and the
readiness number text everywhere adds it. Readiness stays a label with the number on hover (D-007).
Everything is computed on read from the session files; no AI call, nothing new stored. Out of scope:
Trends filters, custom date ranges, new pick sources, charts over time, delivery-based readiness."

## Clarifications

### Session 2026-12-30

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-366 to D-370).

- Q: Does the roadmap's "readiness model" mean a new readiness formula, or building on 012's? → A:
  Build on 012's: the label rule (D-181) and the summary rule (D-200) stay as they are; each
  readiness row gains the earlier mean and a trend, shown in the number text everywhere, and Trends
  shows the foundation readiness label beside each type. One readiness computation remains.
- Q: Is readiness shown as a number or a label (wireframe open question 11)? → A: A label, with the
  number (now including the trend) on hover and on press, as decided in D-007.
- Q: Do the Sessions tab's filters and search also narrow the Trends tab? → A: No. Trends always
  covers every session of the last 30 days (and the 30 before); the filter row stays on Sessions.
- Q: How is a type's average formed: each session's mean score, or every rubric item score pooled?
  → A: Each session's mean score (the score readiness already uses), averaged per type; rubric items
  are pooled only on the weakest card.
- Q: Which change thresholds count as "flat" or "steady"? → A: Under 0.2 points for scores (rubric
  items and readiness), under 0.5 fillers per minute, under 10 words per minute; the comparison uses
  the rounded values shown.

## User Scenarios & Testing *(mandatory)*

After a few weeks of practice the person wants to know whether they are getting better, where they
are weakest, and how they sound. History's Sessions tab is the record of each session, but nothing
yet answers "how am I doing overall?". The Trends tab does: one screen with the average score per
practice type, the rubric items holding them back and whether those are improving, and the delivery
numbers of their spoken answers. The same numbers are what the coach reads when it says a round is
"Almost there", so readiness labels now also say whether they are moving up or down.

### User Story 1 - See how each practice type is going (Priority: P1)

The person opens History, picks the Trends tab and sees, for each practice type they had graded in
the last 30 days, a bar with the average score (out of 5) and how many graded sessions it comes from.
Where their plan has a foundation readiness target for that type, the row also shows the readiness
label (for example "Almost there"), with the number on hover and on press.

**Why this priority**: It is the first card of the tab and the core of "am I improving?". It works
without voice and without a plan.

**Independent Test**: With a library holding graded sessions of two types inside the last 30 days
and one older graded session, open History › Trends: two rows show the right averages and counts,
and the older session is not counted.

**Acceptance Scenarios**:

1. **Given** three graded behavioral sessions in the last 30 days scoring 3.0, 3.5 and 4.0, **When**
   the person opens Trends, **Then** the Behavioral row shows 3.5 and "3 sessions", and its bar is
   filled to 70%.
2. **Given** a graded session from 45 days ago, **When** Trends opens, **Then** it is not part of any
   average on the first card.
3. **Given** the plan has a foundation target for System design and readiness says "Needs work",
   **When** Trends opens, **Then** the System design row shows "Needs work", and hover or press
   shows the readiness number text.
4. **Given** no graded session in the last 30 days, **When** Trends opens, **Then** the card says
   there are no graded sessions in the last 30 days and links to Practice.

---

### User Story 2 - See the weakest rubric items and whether they improve (Priority: P1)

The second card lists the three rubric items (dimensions) with the lowest average score over the
graded sessions of the last 30 days, lowest first, each with its change against the 30 days before:
"↑ from 1.9", "↓ from 3.1", or "flat", or no change text when the item was not scored before.

**Why this priority**: The weakest items say what to practice next; the change says whether the
practice works.

**Independent Test**: With graded sessions in both windows, Trends lists the three lowest items in
order with the right change text.

**Acceptance Scenarios**:

1. **Given** "Specifics and metrics" averages 2.4 in the last 30 days and 1.9 in the 30 days before,
   **When** Trends opens, **Then** the item shows 2.4 and "↑ from 1.9".
2. **Given** an item averaging 2.9 now and 3.0 before, **When** Trends opens, **Then** it shows
   "flat".
3. **Given** an item scored only in the last 30 days, **When** Trends opens, **Then** it shows its
   score and no change text.
4. **Given** only two rubric items were scored in the last 30 days, **When** Trends opens, **Then**
   the card lists those two.

---

### User Story 3 - See delivery trends from spoken answers (Priority: P2)

Three tiles summarise the voice answers of the last 30 days: fillers per minute (with "down from
6.8", "up from 3.0" or "steady" against the 30 days before), the average answer length as m:ss with
"target 2–3 min", and the speaking pace in words per minute (with "steady", "up from" or "down
from").

**Why this priority**: Delivery matters in a real interview, but only people who answer out loud
have these numbers.

**Independent Test**: With voice answers in both windows, the three tiles show the right values and
change texts; with no voice answers the tiles explain how to fill them.

**Acceptance Scenarios**:

1. **Given** voice answers in the last 30 days totalling 10 minutes with 41 fillers and earlier ones
   at 6.8 per minute, **When** Trends opens, **Then** the fillers tile shows 4.1 and "down from 6.8".
2. **Given** voice answers averaging 220 seconds, **When** Trends opens, **Then** the length tile
   shows 3:40 and "target 2–3 min".
3. **Given** pace 152 wpm now and 150 wpm before, **When** Trends opens, **Then** the pace tile shows
   152 wpm and "steady".
4. **Given** no voice answers in the last 30 days, **When** Trends opens, **Then** the tiles say that
   answering out loud in Practice fills them.

---

### User Story 4 - Readiness says whether it is moving (Priority: P2)

Wherever a readiness label appears (Plan, Today, Roles board, the role's Prep tab and now Trends),
hovering or pressing it shows the number text with the trend, for example "3.4 of 5 (target 3.5)
from 3 graded sessions, up from 2.9". The trend compares the mean of the latest three graded
sessions of that target with the mean of the up to three graded sessions before them.

**Why this priority**: It builds the readiness model on what already exists without changing the
labels people have learned.

**Independent Test**: For a target with six graded sessions, the readiness number text names the
earlier mean and the direction; with three or fewer sessions it has no trend.

**Acceptance Scenarios**:

1. **Given** a target's latest three graded sessions average 3.4 and the three before average 2.9,
   **When** the person hovers its label, **Then** the text ends with "up from 2.9".
2. **Given** the latest three average 3.0 and the three before 3.1, **When** the person hovers,
   **Then** the text says "steady".
3. **Given** only two graded sessions for the target, **When** the person hovers, **Then** the text
   has no trend part.
4. **Given** any readiness row, **When** the trend is added, **Then** its label is exactly what it
   was before this feature (the label rule is unchanged).

### Edge Cases

- No library folder: the Trends tab says to choose a library folder in Settings, as the Sessions tab
  does.
- Running sessions are left out of every number; ended-early and interrupted sessions count when
  they have a readable report or voice answers.
- A session whose report cannot be read counts for delivery but not for scores; its file problem is
  already listed on the Sessions tab.
- A session type that is not in the taxonomy shows its id as its name.
- The same rubric item id appearing in several rubrics is one item; it shows the name from the
  newest session.
- A voice answer with zero seconds adds its fillers and words but no time; when the total time is
  zero, the fillers and pace tiles show no value.
- Exactly 30 days ago counts as inside the last 30 days, the same window the coach's pick uses.
- No plan, or no foundation target for a type: the row shows no readiness label.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: History's Trends tab MUST replace the "Coming in M8" placeholder with three parts:
  average score by type, weakest rubric items, and delivery tiles, in the wireframe's order.
- **FR-002**: "The last 30 days" MUST mean sessions started on a local day from today minus 30 days
  to today, and "the 30 days before" from today minus 60 days up to, but not including, today minus
  30 days.
- **FR-003**: A session's score MUST be the mean of its report's rubric item scores (the score the
  plan's readiness already uses); sessions without a readable report have no score.
- **FR-004**: The type card MUST show one row per practice type with at least one scored session in
  the last 30 days: the type's name, the mean (one decimal), the number of sessions, and a bar
  filled to mean ÷ 5. Rows MUST follow the taxonomy's order, then unknown types by id.
- **FR-005**: A type row MUST show the plan's foundation readiness label for that type, when the plan
  has a foundation target for it without a round, with the number text on hover and press (D-007).
- **FR-006**: The weakest card MUST show up to three rubric items, the lowest mean score over the
  last 30 days first (ties by name), each with its mean (one decimal) and change text.
- **FR-007**: Change for scores MUST compare the current mean with the earlier window's mean
  (both one decimal): a difference under 0.2 is "flat", otherwise "↑ from X" or "↓ from X" with X
  the earlier mean; no earlier score means no change text.
- **FR-008**: The fillers tile MUST show fillers per minute over the voice answers of the last 30
  days (total fillers ÷ total speaking minutes, one decimal) and its change against the earlier
  window: under 0.5 per minute "steady", otherwise "down from X" or "up from X".
- **FR-009**: The length tile MUST show the average speaking seconds per voice answer as m:ss and
  the text "target 2–3 min".
- **FR-010**: The pace tile MUST show words per minute over the voice answers of the last 30 days
  (total words ÷ total speaking minutes, whole number) and its change: under 10 wpm "steady",
  otherwise "up from X" or "down from X".
- **FR-011**: Every readiness row MUST carry the mean of the up to three graded sessions before the
  latest three (the same sessions selection and round rule as the label) and a trend: up, down or
  steady (difference under 0.2 is steady), or none when there are no earlier sessions.
- **FR-012**: The readiness number text MUST add ", up from X", ", down from X" or ", steady" after
  the session count when the row has a trend, on every screen that shows a readiness label.
- **FR-013**: Readiness labels and their rule (D-181) and the one-row summary rule (D-200) MUST stay
  unchanged.
- **FR-014**: Running sessions MUST be excluded from every Trends number.
- **FR-015**: Trends MUST be computed on read from the session files and the plan; no file is
  written and no AI call is made.
- **FR-016**: When there is no scored session in the last 30 days the type card MUST say so and link
  to Practice, and the weakest card MUST say there is nothing to rank yet; when there is no voice
  answer in the last 30 days the delivery tiles MUST say that answering out loud fills them.
- **FR-017**: The Trends tab MUST be keyboard and screen-reader usable: values are text, bars are
  decorative, and it works at 360 px width.

### Key Entities

- **Trends view**: what the tab shows for today: the type rows, the weakest items, the delivery
  tiles and whether a library folder is set. Derived, never stored.
- **Type row**: type id and name, mean score, number of sessions, optional readiness row.
- **Rubric item trend**: item id and name, current mean, earlier mean or none, change.
- **Delivery tile values**: current and earlier fillers per minute, average answer seconds, words per
  minute, number of voice answers.
- **Readiness row (extended)**: 012's readiness row plus the earlier mean and the trend.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From History, the person reaches all trend numbers with one press on the Trends tab.
- **SC-002**: For a fixed set of session files and a fixed day, every number on the Trends tab is the
  same on every load (deterministic) and matches a hand calculation.
- **SC-003**: Every readiness label shown before this feature shows the same label after it.
- **SC-004**: The Trends tab opens in under one second with 500 sessions in the library.
- **SC-005**: The Trends tab passes an automated accessibility check and has no horizontal scrolling
  at 360 px.

## Assumptions

- The windows are fixed at 30 days; the coach's pick already uses the same window (013).
- Fillers and pace use the same speaking time and counts as the session's Delivery card (016,
  D-250), summed over answers rather than averaged per session.
- The 2–3 minute answer target is a fixed text; answers of every type count toward the average.
- The coach's pick keeps its own rules (D-195); it already reads the same session facts.
- Trends is not filtered by role or type in this feature; the Sessions tab's filters do not apply
  to it.
