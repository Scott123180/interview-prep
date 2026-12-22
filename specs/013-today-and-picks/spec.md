# Feature Specification: Today and the coach's pick

**Feature Branch**: `013-today-and-picks`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 013-today-and-picks (roadmap M4): Today screen, coach's pick
with reasons, Practice 'Coach's pick' tab, readiness by role and round. Screens: `today` (notes
1-5) and `setup` (notes 1-3, the Coach's pick tab). The coach's pick is the single best next
practice with 1-3 concrete reasons and 2 alternates. Candidates are deterministic (this week's
undone plan items, weak rubric dimensions from recent feedback, upcoming rounds by date,
never-practiced questions in weak categories, the foundation-floor balance) and scored by a
documented formula; the AI (`coach` job) only writes the reason text and may reorder within the
top 3, in one structured call cached as a file with its time, refreshed after a session and on the
first open each day (D-006). If the AI fails, the deterministic pick shows with template reasons
and a small note. Today shows greeting and date, the pick card (Start, Not today), this week's
progress and capacity, upcoming rounds in the next 14 days with readiness labels, the last
session's signal, new inbox items, and nudges (no plan, unconfirmed level). Practice opens on
Coach's pick when a plan exists, else on All options; See all options prefills the form from the
top pick. Readiness labels from 012's computation appear on Today and on the Roles board cards.
The behind-schedule banner and re-planning (014) and coach chat (015) are out of scope."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Is there a coach's pick before a plan exists? → A: No. Without a plan Today shows the "No plan
  yet" nudge with "Get started" as its primary action, and Practice opens on All options with the
  pick tab pointing to Getting started; no AI call is made.
- Q: When does the coach word the reasons: while the screen waits, in the background when a session
  ends, or when a screen next finds the saved pick out of date? → A: When Today or Practice next
  finds it out of date (new day, or a session finished or graded since): the deterministic pick
  shows at once with template reasons and a "writing" status, and the screen asks for the wording;
  no background AI call runs at session end, so a session that is then graded does not cost two
  calls.
- Q: Does "Not today" change the plan? → A: No. It sets the pick aside for the rest of the day only
  (stored with the saved picks, not logged in What changed); the plan item stays to do.
- Q: Are Today's plan items checkboxes as in the wireframe? → A: No. Today lists today's items with
  their layer tag and state, read only, with "Open plan"; marking done or skipped stays on the plan
  screen, so Today keeps one primary action.
- Q: Which wireframe extras stay off Today? → A: Start opens Practice prefilled (as plan links do)
  instead of starting the interview directly; the "Short on time?" alternative is left out (the
  alternates serve that); there is no "Ask the coach" control until coach chat (015); the behind
  banner (014) has an empty, hidden slot.

## User Scenarios & Testing *(mandatory)*

The person prepares for several roles with a few hours a week and a plan built in 012. Each time
they open the app they want one answer: what should I practice now, and why? Today gives that
answer first, names the role it serves and what else it counts toward, and lets them start it in
one press or ask for something else. Around it, Today shows where the week stands, what is coming
up across their roles and how ready they are for it. Practice offers the same pick and two
alternates before the full form.

### User Story 1 - See the coach's pick and start it (Priority: P1)

The person opens Today. Under a greeting and the date they see the coach's pick: a title (for
example "Pitch and 'why Kestrel' run"), the role it serves ("for Kestrel Health") and what else it
counts toward ("also counts toward the foundation"), what it is ("Mock · 30 min"), whether it is
from the plan, and 1-3 short reasons ("Kestrel's recruiter screen is tomorrow."). The primary
action Start opens Practice with the form prefilled for that practice (question or type, role and
round). "Not today" puts the pick aside for the day and shows the next alternate in its place.

**Why this priority**: This is the reason Today exists: one clear next step with a reason.

**Independent Test**: With a plan whose current week holds an undone practicable item, open Today
and check the pick card shows that item with reasons, Start opens Practice prefilled with it, and
Not today replaces it with an alternate.

**Acceptance Scenarios**:

1. **Given** a plan with an undone practicable item this week, **When** Today opens, **Then** the
   pick card shows one pick with its title, role tag, what it counts toward, kind and length,
   1-3 reasons, a primary Start and a "Not today" action.
2. **Given** the pick, **When** the person presses Start, **Then** Practice opens with the form
   prefilled for the pick (its question or type, and the role and round for role work).
3. **Given** the pick and two alternates, **When** the person presses Not today, **Then** the first
   alternate becomes the pick at once, and the set-aside pick does not come back that day.
4. **Given** every candidate was set aside today, **When** Today shows, **Then** the card says
   there are no more picks today and links to all practice options.

---

### User Story 2 - Reasons that sound like a coach, and still work without the AI (Priority: P1)

The candidates and their order are computed from the person's own data by fixed rules, each with
plain template reasons. Once per day, and again after a session ends, the coach AI rewrites the
reasons of the top three in a short, friendly voice and may reorder those three; the result is
saved as a readable file with the time it was made, so opening Today again does not call the AI.
While the wording is being written the deterministic pick is shown with a short "writing" status.
If the AI fails, the deterministic pick stays with its template reasons and a small note says the
coach could not word them, with a way to try again.

**Why this priority**: Reasons make the pick trustworthy; the pick must never depend on the AI
being available.

**Independent Test**: With the fake coach scripted to answer, check the reasons shown are the
coach's, the file is written with its time, and a second open makes no AI call. With the fake
scripted to fail, check the same pick shows with template reasons and the note.

**Acceptance Scenarios**:

1. **Given** no saved pick for today, **When** Today opens, **Then** the deterministic pick shows
   at once with template reasons and a "writing" status, then the coach's reasons replace them.
2. **Given** a saved pick for today and no new finished session since, **When** Today or Practice
   opens, **Then** the saved pick shows and the AI is not called.
3. **Given** a saved pick from yesterday, **When** Today first opens today, **Then** the pick is
   computed and worded again.
4. **Given** a session that ended (or was graded) after the saved pick, **When** Today or Practice
   opens next, **Then** the pick is computed and worded again.
5. **Given** the coach AI fails or answers something unusable, **When** the wording step runs,
   **Then** the deterministic pick shows with its template reasons and a small note ("The coach
   couldn't word today's reasons, so these are the plain ones.") with "Try again"; no other
   provider or model is tried.
6. **Given** the coach reorders the top three, **When** the pick shows, **Then** the coach's first
   is the pick and the other two are the alternates.

---

### User Story 3 - Where the week stands and what's coming up (Priority: P1)

Around the pick, Today shows: this week's plan progress (items done of those planned, and planned
versus available hours), the plan items for today tagged by layer, the rounds coming up across
active roles in the next 14 days with each one's readiness label, the last session with its hiring
signal and a link to its report, and the number of new inbox items with a link to the inbox.

**Why this priority**: The pick is only credible next to the facts it is based on.

**Independent Test**: With the fixture plan, roles, sessions and inbox, open Today and check each
section shows the expected numbers, dates, labels and links.

**Acceptance Scenarios**:

1. **Given** a plan whose current week has 5 planned items of which 2 are done, **When** Today
   opens, **Then** it shows "2 of 5 done" and the week's planned and available hours, and finishing
   a session that completes an item raises the count.
2. **Given** an active role with a round dated within 14 days, **When** Today opens, **Then** the
   round is listed with its date, company and readiness label (number on hover and on press).
3. **Given** a graded last session, **When** Today opens, **Then** it shows the session's type,
   date and hiring signal and links to its report; an ungraded one links to its report page to get
   feedback.
4. **Given** two new inbox items, **When** Today opens, **Then** it shows "2 new in your inbox"
   with a link to the inbox.

---

### User Story 4 - Nudges when something is missing (Priority: P1)

Without a plan, Today has no pick: its primary action is "Get started", which opens the plan
intake, with a line saying the coach picks once there is a plan. For each active role whose level
is not confirmed, Today shows a nudge naming the role with a link to confirm the level.

**Why this priority**: A first-run person must land on a clear next step.

**Independent Test**: With no plan, open Today and check the Get started nudge is the primary
action and Practice opens on All options; with an active role whose level is suggested, check the
level nudge links to that role.

**Acceptance Scenarios**:

1. **Given** no plan, **When** Today opens, **Then** it shows "No plan yet" with primary "Get
   started" linking to the plan intake, and no pick card.
2. **Given** an active role with a suggested (not confirmed) level or no level, **When** Today
   opens, **Then** a nudge "Confirm <Company>'s level" links to the role.
3. **Given** no library folder, **When** Today opens, **Then** it says to choose a library folder
   in Settings with a link.

---

### User Story 5 - The Coach's pick tab in Practice (Priority: P2)

Practice opens on Coach's pick when a plan exists, else on All options. The tab shows up to three
cards (the pick first, marked as recommended, then the alternates), each with its length or kind,
its reasons and Start; a card from the plan says so. "See all options" switches to All options
with the form prefilled from the top pick. Opening Practice with a prefill in the address (from a
plan item, a pick's Start or "Practice again") opens All options as before.

**Independent Test**: With a plan, open Practice and check the pick tab is selected with the cards;
See all options shows the form prefilled from the top pick. Without a plan, Practice opens on All
options.

**Acceptance Scenarios**:

1. **Given** a plan, **When** Practice opens without a prefill, **Then** Coach's pick is the
   selected tab and shows the pick and up to two alternates, each with Start.
2. **Given** the pick tab, **When** the person presses See all options, **Then** All options shows
   with the form prefilled from the top pick.
3. **Given** no plan, **When** Practice opens, **Then** All options is selected and the Coach's pick
   tab says the coach picks once there is a plan, with a link to Getting started.
4. **Given** an address with a prefill, **When** Practice opens, **Then** All options is selected
   with that prefill.

---

### User Story 6 - Readiness by role and round (Priority: P2)

Today has a "Readiness by role" section listing, per plan layer (each role overlay and the
foundation), its readiness rows ("Onsite · Behavioral") with the 012 label; the Roles board shows
a readiness label on each card of a role in the plan, and a foundation line above the board. The
labels and numbers come from the plan's readiness, so they always match the Prep plan and the role
Prep tab.

**Independent Test**: With the fixture plan, check Today's readiness section and the Roles board
cards show the same labels as the plan screen.

**Acceptance Scenarios**:

1. **Given** a plan with readiness targets for two roles and the foundation, **When** Today opens,
   **Then** each layer is listed with its rows and labels, the number on hover and press.
2. **Given** a role in the plan with several readiness rows, **When** the Roles board shows, **Then**
   its card shows the weakest of its labels (needs work before almost there before not measured
   yet before on track) with that row's number on hover.
3. **Given** a role not in the plan, **When** the board shows, **Then** its card has no readiness
   label.

### Edge Cases

- Plan exists but the current week has no practicable undone item and nothing else qualifies: the
  card says the plan has nothing left to practice this week and links to all options.
- The plan has ended or not started this week: plan items do not qualify; other candidates still
  do; progress says the plan ended with a link to revise it.
- A plan item for a type that cannot be practiced yet (system design, coding) or a story or
  research item: not a candidate.
- A plan item for a role that is now closed, archived or missing: not a candidate.
- Two candidates lead to the same practice: they merge into one, keeping the higher score and both
  reasons (at most 3).
- The saved picks file is unreadable or invalid: it is ignored and rewritten on the next refresh.
- Two refreshes asked at once (two tabs): one AI call runs and both get its result.
- The person sets aside a pick and a new session then refreshes the picks: set-aside picks stay
  aside for the rest of the day.
- A role round with no date: never an upcoming-round candidate and not listed in Coming up.

## Requirements *(mandatory)*

### Functional Requirements

**Candidates and scoring**

- **FR-001**: The system MUST compute the coach's pick candidates only when a valid plan exists,
  from: (a) the current plan week's to-do items that have a question or a category of a type that
  can be practiced now and whose layer is the foundation or an active role; (b) weak rubric
  dimensions (latest score 2 or lower) in the newest 5 graded sessions of the last 30 days; (c) dated, not
  done rounds of active roles from today to 14 days ahead, not already covered by a current-week
  to-do item for that role and round; (d) one never-practiced question per weak category (a
  category with a readiness label of "Needs work" or "Almost there", or with a weak dimension).
- **FR-002**: Each candidate MUST get a score from a documented, deterministic formula with named
  parts (base by source, today's or an overdue day, round urgency, readiness, the foundation-floor
  balance, variety), and candidates MUST be ordered by score, then source, then a stable key.
- **FR-003**: The foundation-floor balance MUST add a bonus to plan-item candidates counting
  toward the foundation while the foundation's share of this week's done minutes is below the plan's floor.
- **FR-004**: Candidates leading to the same practice MUST merge, keeping the higher score and up
  to 3 reasons.
- **FR-005**: Every candidate MUST carry 1-3 template reasons naming concrete facts (the day it is
  planned, a round and how many days away, a dimension score and the session date, a readiness
  label, the foundation floor).
- **FR-006**: Readiness labels MUST come from the plan's existing readiness computation and plan
  item states from its existing session matching; they MUST NOT be computed a second way.

**Wording and the cache**

- **FR-007**: The system MUST make at most one `coach` AI call per refresh, sending only the top 3
  candidates' titles, kinds, roles, round names and dates, and template reasons; the answer gives
  1-3 short reasons per candidate and may reorder the three. An answer that is not a reordering of
  the three or breaks the length limits MUST be treated as a failure.
- **FR-008**: The result MUST be saved as a readable file in the plan folder with the time it was
  made, the day, a fingerprint of its inputs, each pick's key, score, score parts and reasons, and
  how it was worded (coach or template, and the AI used or the failure).
- **FR-009**: The saved result MUST be reused while its day is today and its fingerprint (the day,
  the plan build, the finished and graded sessions and the top 3 candidates) matches; otherwise the
  pick MUST be shown at once with template reasons and marked as needing a refresh, which the
  screen then asks for.
- **FR-010**: If the AI fails, the system MUST save and show the deterministic order with template
  reasons and a note, MUST NOT try another provider or model, and MUST offer "Try again".
- **FR-011**: Concurrent refreshes MUST share one AI call.
- **FR-012**: "Not today" MUST NOT change the plan or its change log. It MUST record the pick's key for the day in the same file without calling
  the AI; set-aside keys MUST be left out of the pick and alternates for the rest of that day.

**Today**

- **FR-013**: Today MUST show a greeting by time of day, the date, the number of active roles and
  the next dated event across them.
- **FR-014**: Today MUST show the pick card with the role it serves, what else it counts toward,
  kind and length, from-the-plan marker, 1-3 reasons, primary Start (Practice prefilled) and Not
  today; and which coach AI words the reasons.
- **FR-015**: Today MUST show this week's progress: done items of planned (skipped items not
  counted as planned), planned and available hours, and today's plan items tagged by layer with
  their state (read only), with a link to the plan.
- **FR-016**: Today MUST list dated, not done rounds of active roles from today to 14 days ahead,
  by date, each with its company, round name, date and readiness label (the weakest of the role's
  rows for that round, else of its overall rows; none when the role is not in the plan).
- **FR-017**: Today MUST show the newest finished session with type, date and hiring signal (or
  "not graded yet") and a link to its report, or say there are no sessions yet.
- **FR-018**: Today MUST show the number of new inbox items with a link to the inbox.
- **FR-019**: Without a plan Today MUST show the Get started nudge as its primary action instead of
  the pick; it MUST show a nudge for each active role whose level is not confirmed, linking to the
  role.
- **FR-020**: Today MUST show readiness by role: per plan layer its rows with labels.
- **FR-021**: Today MUST keep a hidden place for the behind-schedule banner (014) and MUST NOT
  show coach chat controls (015) or the wireframe's "Short on time?" option.

**Practice and Roles**

- **FR-022**: Practice MUST open on Coach's pick when a plan exists and the address has no
  prefill, else on All options; the pick tab MUST show the pick and up to two alternates as cards
  with Start, the plan's item marked.
- **FR-023**: "See all options" MUST switch to All options with the form prefilled from the top
  pick.
- **FR-024**: The Roles board MUST show on each card of a role in the plan the weakest readiness
  label of its rows, and a foundation readiness line above the board when a plan exists.

**General**

- **FR-025**: Every new screen part MUST be keyboard and screen-reader accessible, keep one
  primary action per screen and work at 360 px width.
- **FR-026**: Without a library folder, Today and the pick tab MUST say so and link to Settings.

### Key Entities

- **Candidate**: one possible next practice: a key, its source (plan item, round, weak dimension,
  new question), title, kind and length, the role and round it serves, what it counts toward, the
  Practice prefill, score with parts, template reasons.
- **Saved picks** (`plans/main/picks.yaml`): generated time, day, input fingerprint, wording (coach
  or template, AI used, failure), the worded top picks (key, score, parts, reasons) and the keys set
  aside today.
- **Today view**: greeting facts, week progress, today's items, upcoming rounds with readiness, the
  last session, new inbox count, nudges, readiness rows.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From opening the app, the person can start the coach's pick in two presses (Start,
  then Start interview).
- **SC-002**: Opening Today a second time on the same day with no new session shows the pick
  without any AI call.
- **SC-003**: With the AI unavailable, Today still shows a pick with reasons every time.
- **SC-004**: Readiness labels on Today, the Roles board, the plan and the role Prep tab agree for
  the same plan in 100% of cases.
- **SC-005**: Today and Practice's pick tab are fully usable by keyboard, pass automated
  accessibility checks and do not scroll sideways at 360 px.

## Assumptions

- The plan, its readiness and its item states come from 012's plan view; the roles, history and
  inbox modules already expose what Today needs.
- "Weak" means a rubric dimension scored 2 or lower out of 5, or a readiness label of "Needs work"
  or "Almost there".
- System design and coding practice arrive in M7, so plan items and questions of those types are
  not candidates; story and research items are not practice sessions and are not candidates.
- Start opens Practice prefilled rather than starting the interview directly, as plan links do.
- The person's time zone is the machine's; "today" is the local day.
