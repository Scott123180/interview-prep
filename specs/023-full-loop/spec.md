# Feature Specification: Full loop

**Feature Branch**: `023-full-loop`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Feature 023-full-loop (roadmap M8, row: Multi-round sessions, as a
role's real loop; screen setup). Practice › All options offers the interview type Full loop:
several rounds back to back. A loop is an ordered set of rounds, each an ordinary practice session
of an existing kind (behavioral, people management, open-ended, system design, coding) through the
existing live session; no new interview engine. For a role the loop is the role's upcoming rounds,
each typed and given an interviewer from its name with 011's rules; for General it is a standard
loop for the level's track, kept as data. The person reviews the rounds before starting and can
change a round's type and interviewer or leave it out. Each round session knows it is round N of M;
when a round ends the live screen offers the next round first. A loop page lists the rounds with
status, signal and score, grades the ungraded ended rounds one after another, and gives a debrief
once every round is graded. The loop is a library file; each round's session file names its loop
and round. History labels loop rounds and links to the loop. Readiness and Trends count each graded
round like any session. A role's Prep tab gains Practice the full loop. Out of scope: plan items
and picks for whole loops, coach feedback between rounds, one combined transcript, new AI prompts,
offers."

## Clarifications

### Session 2026-12-30

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-377 to D-381).

- Q: How is the overall loop signal formed from the round signals? → A: The lower median of the
  round signals (ordered strong no to strong hire), capped at "Lean no" when any round is "Strong
  no"; strongest and weakest rounds are the highest and lowest round scores (ties: the earlier
  round). It is a practice estimate, labelled as such, not a hiring decision.
- Q: Where does the standard loop for General practice live? → A: In the scale data: each track in
  `scale.yaml` may list a standard loop (round name, type, optional interviewer). The built-in
  scale ships an EM loop (Recruiter screen, Hiring manager, Behavioral, System design) and an IC
  loop (Recruiter screen, Coding, System design, Behavioral).
- Q: When are loop rounds graded? → A: Only on press: from a round's "See this round's feedback"
  link (which grades on arrival, D-098) or the loop page's "Grade the loop"; ending a round never
  grades by itself, so a real loop's "no feedback between rounds" holds and no AI time is spent
  unasked.
- Q: Does a loop keep the form's single Interviewer and Pushback choices? → A: No. Each round has
  its own interviewer (from its name, changeable per round) and uses that interviewer's default
  pushback; the form's Interviewer, Pushback and Questions from controls are replaced by the round
  list while Full loop is chosen.
- Q: What is the default length per round? → A: 45 minutes, the usual onsite round; any length
  choice still applies, and design and coding rounds keep their phase timing.

## User Scenarios & Testing *(mandatory)*

The person has an onsite at Northwind in two weeks: five rounds in one day. Practicing one round at
a time does not prepare them for the day itself: switching from a values conversation to a system
design to a hiring-manager chat, and keeping their energy up. A full loop runs the role's real
rounds back to back, each with the right kind of interviewer, and afterwards shows how each round
went and what the day as a whole would likely have looked like to a hiring committee.

### User Story 1 - Plan and start a loop for a role (Priority: P1)

In Practice › All options the person picks the interview type "Full loop" and Practice for
"Northwind · Senior EM". The form lists Northwind's upcoming rounds in order, each with the
interview type and interviewer taken from its name ("Values" → Behavioral, "Hiring manager" →
People management with the Hiring manager interviewer, "System design" → System design). A round
whose name says nothing the app recognises ("Lunch") is marked as left out until a type is picked.
The person changes one interviewer, leaves one round out, picks a length per round and presses
Start loop. Round 1 opens as a normal live interview, with "Loop round 1 of 4" in its header.

**Why this priority**: Without planning and starting there is no loop. It delivers the core value:
rehearsing the role's real day.

**Independent Test**: With a role holding four upcoming rounds, open Practice, choose Full loop and
the role, check the listed rounds and their types, press Start loop, and see round 1's live screen
labelled as round 1 of the loop.

**Acceptance Scenarios**:

1. **Given** a role with upcoming rounds "Values", "Hiring manager", "System design" and "Lunch",
   **When** the person picks Full loop and that role, **Then** the loop lists the four rounds in
   date order with types Behavioral, People management, System design and "Left out" for Lunch.
2. **Given** the listed loop, **When** the person picks a type for "Lunch", **Then** that round
   joins the loop with a matching interviewer, and the count of rounds updates.
3. **Given** a loop whose round 3 is a coding round at a level with no coding problems, **When**
   the person presses Start loop, **Then** nothing starts and the message names round 3 and why.
4. **Given** a valid loop, **When** the person presses Start loop, **Then** round 1 starts as a
   live interview of its type with its interviewer, and its header says "Loop round 1 of N".
5. **Given** a role with no upcoming rounds, **When** the person picks Full loop and that role,
   **Then** the form uses the standard loop for the role's track and says the role has no upcoming
   rounds, with a link to the role page.

---

### User Story 2 - Run the rounds back to back (Priority: P1)

When round 1 ends (the interviewer closes it, or the person presses End), the live screen does not
jump to feedback. It says "Round 1 of 4 done" and offers "Start round 2: Hiring manager" as the
main action, with links to the loop overview and to this round's feedback. Pressing it opens round
2's live screen. After the last round the screen says the loop is complete and offers the loop
report.

**Why this priority**: Running back to back is what makes it a loop rather than four sessions.

**Independent Test**: Start a two-round loop, finish round 1, press Start round 2, finish it, and
reach the loop report.

**Acceptance Scenarios**:

1. **Given** round 1 of 3 is running, **When** it ends, **Then** the screen shows "Start round 2:
   <name>" as the primary action, a link to the loop overview and a link to this round's feedback.
2. **Given** the person presses End during a round and confirms, **Then** the same between-rounds
   panel appears instead of the feedback page.
3. **Given** the last round ends, **When** the panel shows, **Then** it says the loop is complete and
   its primary action opens the loop report.
4. **Given** a round of the loop is still running, **When** a request to start another round of
   the same loop arrives, **Then** it is refused with a message saying a round is still running.

---

### User Story 3 - Loop report and debrief (Priority: P2)

The loop page lists every round: its number, name, type, interviewer, length and status (not
started, running, ended, complete), and once graded its hiring signal and score, with links to that
round's feedback report and History session. While rounds are ungraded the page's main action is
"Grade the loop": it grades each ended round without a report, one after another, showing which
round is being graded. When every round is graded, a debrief shows an overall loop signal by a
fixed rule and names the strongest and weakest rounds. If the loop is not finished, the main
action is to start the next round.

**Why this priority**: A loop without a combined view is just separate sessions; the debrief is
what a real loop ends in. It builds on stories 1 and 2.

**Independent Test**: With a finished two-round loop whose rounds are ungraded, open the loop page,
press Grade the loop, see both rounds graded in turn and the debrief appear.

**Acceptance Scenarios**:

1. **Given** a loop with round 1 ended and round 2 not started, **When** the person opens the loop
   page, **Then** round 1 shows "Ended" with a feedback link, round 2 shows "Not started", and the
   primary action is "Start round 2".
2. **Given** a finished loop with two ungraded rounds, **When** the person presses Grade the loop,
   **Then** the rounds are graded one after another with progress naming the round, and each row
   then shows its signal and score.
3. **Given** grading of round 2 fails, **When** the failure arrives, **Then** grading stops, the
   message is shown with Try again, and round 1's grade is kept.
4. **Given** every round is graded, **When** the page shows, **Then** a debrief gives the overall
   loop signal and names the strongest and the weakest round by score.

---

### User Story 4 - A standard loop at a generic level (Priority: P2)

Without a role, the person picks Full loop with Practice for General at "Staff" and sees the
standard loop for individual contributors (for example a recruiter screen, coding, system design
and behavioral), which they can change the same way, then start.

**Why this priority**: Useful before any role exists, but secondary to rehearsing a real loop.

**Independent Test**: With no roles, choose Full loop, check the standard IC loop for an IC level
and the standard EM loop after switching to an EM level, start it.

**Acceptance Scenarios**:

1. **Given** Practice for General and an IC level, **When** Full loop is chosen, **Then** the form
   lists the standard IC loop from the scale data; switching to an EM level lists the EM loop.
2. **Given** a scale file without a standard loop for the track, **When** Full loop is chosen with
   General, **Then** the form says there is no standard loop for that track and how to add one, and
   Start loop is disabled.

---

### User Story 5 - Loops in History, readiness and the role page (Priority: P3)

In History each loop round shows "Loop round 2 of 4" linking to the loop page, and the session page
says which loop it belongs to. Each graded round of a role loop counts toward that role's readiness
for its round and toward Trends exactly like a single session. On the role's Prep tab the rounds
card offers "Practice the full loop", which opens Practice on Full loop for that role.

**Why this priority**: Connects the loop to the rest of the app; the loop works without it.

**Independent Test**: After a role loop with one graded round, see the label and link in History,
the role's readiness for that round measured, and the Prep tab link opening Full loop.

**Acceptance Scenarios**:

1. **Given** a session that is round 2 of a 4-round loop, **When** History lists it, **Then** it
   carries the label "Loop round 2 of 4" linking to the loop page.
2. **Given** a graded loop round for role Northwind's round "System design", **When** the plan's
   readiness for that round is read, **Then** it counts that session.
3. **Given** a role with upcoming rounds, **When** the person presses "Practice the full loop" on
   its Prep tab, **Then** Practice opens on All options with Full loop and the role chosen.

### Edge Cases

- A role round is renamed or removed between rounds: that round still runs for the role, without
  the round link (so it counts toward the role but not toward that round's readiness).
- A round's session folder is deleted from History: the round shows as not started again and can be
  run again.
- The role is archived or closed mid-loop: starting the next round refuses as for any role session.
- The app restarts during a round: that round shows as interrupted (006's rule), counts as ended,
  and the next round can start.
- A loop with a single round (the others left out) is allowed.
- Every round left out: Start loop is disabled with a hint.
- More upcoming rounds than the loop limit: the first rounds up to the limit are listed and the
  form says how many were not.
- The loop file is hand-edited into an invalid state: the loop page names the file and the field.
- A loop link to an unknown loop: the page says the loop does not exist.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The "Full loop" interview type in Practice › All options MUST be available (no longer
  "Coming in M8").
- **FR-002**: With Full loop and a role, the loop MUST list the role's upcoming rounds (not done,
  dated today or later or undated; dated first by date, then undated in listed order).
- **FR-003**: Each listed round's type MUST come from its name with 011's rule (D-153: the earliest
  available category whose name, id or `rounds` word starts a word of the name); a round whose name
  names no available type MUST be shown as left out until a type is picked.
- **FR-004**: Each round's interviewer MUST be the persona its name names (D-163), else the role's
  research persona, else the general default interviewer; only personas allowed for the role are
  offered.
- **FR-005**: With Full loop and General, the loop MUST be the standard loop of the chosen level's
  track, read from the scale data (an optional loop list per track); each standard round names a
  type and optionally an interviewer. The built-in scale ships an EM and an IC loop.
- **FR-006**: A role with no upcoming rounds MUST fall back to the standard loop of its track, with
  a note and a link to the role page.
- **FR-007**: The person MUST be able to change each round's type and interviewer and leave any
  round out; the loop holds 1 to 8 rounds.
- **FR-008**: Level, length per round (default 45 minutes), answer mode and interviewer voice MUST be
  chosen once and apply to every round; system design and coding rounds keep their phase timing (a
  question-count length becomes their base minutes, as in single sessions). While Full loop is
  chosen, the round list replaces the Interviewer, Pushback and Questions from controls.
- **FR-009**: Each round's questions MUST come from its type's category at the loop's level, with
  the role's confirmed themes first and never-practiced questions first (006, 011); coding rounds
  only take problems with tests (021). Each round's interviewer uses its own default pushback.
- **FR-010**: Start loop MUST check every round before anything starts and refuse with a message
  naming the first failing round (its number and name) and the reason.
- **FR-011**: Starting a loop MUST save the loop to a file in the library and start round 1 as an
  ordinary session of its type, for the role and round when the loop is for a role.
- **FR-012**: Every round session's file MUST record its loop and its round number and the round
  count; the live header MUST show "Loop round N of M".
- **FR-013**: When a loop round ends (completed, or ended by the person), the live screen MUST show
  a between-rounds panel whose primary action starts the next round, with links to the loop page
  and to this round's feedback; ending a loop round MUST NOT open the feedback page and MUST NOT
  grade the round (grading happens only on press).
- **FR-014**: After the last round the panel MUST say the loop is complete, with the loop report as
  its primary action.
- **FR-015**: Starting the next round MUST start the first round without a session, and MUST be
  refused while any round of the loop is running or when every round has started.
- **FR-016**: The loop page MUST list every round with number, name, type, interviewer, length,
  status and, when graded, hiring signal and score, with links to its feedback report and History
  session once it has a session.
- **FR-017**: The loop page's primary action MUST be: Rejoin round N while one runs; else Start round
  N while rounds remain; else Grade the loop while ended rounds lack a report; else none.
- **FR-018**: Grade the loop MUST grade the ended, ungraded rounds one at a time with 007's grading,
  showing which round is being graded; a failure stops it, shows the message and offers Try again.
- **FR-019**: When every round has a report, the loop page MUST show a debrief: an overall loop
  signal (the lower median of the round signals, capped at "Lean no" when any round is "Strong
  no"), and the strongest and weakest rounds by score (ties: the earlier round), labelled as a
  practice estimate.
- **FR-020**: History MUST show "Loop round N of M" on loop round sessions, linking to the loop
  page; the session page MUST link to the loop as well.
- **FR-021**: Each graded loop round MUST count toward readiness, Trends, plan item progress and the
  role timeline exactly as a single session of its type, role and round does; no rule special to
  loops is added there.
- **FR-022**: The role Prep tab's rounds card MUST offer "Practice the full loop" opening Practice ›
  All options with Full loop and the role chosen; a `type=full-loop` Practice address MUST open All
  options on Full loop.
- **FR-023**: No new AI job or prompt is added; rounds use the interviewer job and grading uses the
  grader job, through the provider interface.
- **FR-024**: The loop form and page MUST work by keyboard and screen reader and at 360 px wide.

### Key Entities

- **Loop**: one planned and run full loop: when it was created, the role it is for (optional), the
  level, the length per round, answer mode and interviewer voice, and its ordered rounds.
- **Loop round**: name, type, interviewer and pushback, and the session it ran as (once started).
- **Standard loop**: per track in the scale data, an ordered list of round names with a type and an
  optional interviewer.
- **Loop round session**: an ordinary session whose record says its loop, round number and count.
- **Loop debrief**: derived on read: overall signal, strongest and weakest round.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From Practice, a person can start a loop for a role with its real rounds in at most
  three choices and one press (type, role, optional changes, Start loop).
- **SC-002**: Moving from one finished round to the next takes one press.
- **SC-003**: 100% of loop rounds appear in History with their loop label, and each graded round
  changes its role round's readiness exactly as a single session would.
- **SC-004**: A refused Start loop always names the round at fault; no partial loop is saved.
- **SC-005**: The loop page and form pass the automated accessibility check and fit 360 px.

## Assumptions

- A loop round is an ordinary session in every way (file, transcript, feedback, History, delete);
  only the loop link is added.
- Feedback timing stays "At the end" per round (after-each feedback is not available yet).
- The standard loops are seed data in the built-in scale file; a library scale that replaces it
  without loops has none.
- The loop limit of 8 rounds covers common onsite days (4 to 6 rounds).
- Grading the rounds is on press (the loop page or a round's feedback link), as 007 grades on press
  or on arrival from the end of an interview.
