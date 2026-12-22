# Feature Specification: Practice for a role

**Feature Branch**: `011-practice-for-role`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 011-practice-for-role (roadmap M3, last feature): a mock
tailored to a role: its confirmed level, its job description themes and its rounds, through a
'Practice for' option in Practice and a Prep tab on the role page. Screens: `setup` (note 7) and
`role` (Prep tab; notes 4 and 7). Picking a role preselects the level (confirmed, or suggested and
marked unconfirmed), the track, the type from the next upcoming round and a persona hint; the user
can change everything. Job description themes are extracted once by one structured call of the
`extraction` job, cached in `roles/<slug>/themes.yaml` with source quotes and the provider and
model used, shown as a suggestion to edit or confirm, re-extracted on request or when the job
description changes. Question selection for a role weights questions toward the confirmed themes
and the round type with a deterministic score. The interviewer's system prompt gets the role
context (company, title, level, themes, round) through a prompt-file variable; only role fields and
themes are sent. Sessions record the role and round; History filters by role; grading uses the
role's level. The Prep tab shows themes, upcoming rounds with 'Practice this round', and the
role's recent sessions with their signals; readiness and plan content are M4. Ending a role
session adds a 'Practiced' event to the role's timeline. One E2E journey and a gate screenshot of
the Prep tab."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: When does theme extraction run: on its own when the Prep tab opens or the job description
  changes, or only when the person presses a button? → A: Only on press ("Extract themes", "Extract
  again"); a changed job description marks the themes out of date and offers "Extract again". Same
  rule as the inbox (D-131): the AI never spends the person's limits on its own.
- Q: How does a round's name map to an interview type and a persona: a list in code, or data? →
  A: Data. A category matches when its name, its id or one of a new optional `rounds` word list in
  `taxonomy.yaml` starts a word of the round name; the earliest match in the name wins, skipping
  types not available yet. A persona matches when its name appears in the round name.
- Q: Do suggested (unconfirmed) themes steer selection and the interviewer? → A: No. Only confirmed
  themes are used (constitution VI: an inference is applied only once confirmed).
- Q: When does ending a role session add a timeline event? → A: When it ends (completed or ended
  early) with at least one answer; a session ended before any answer adds nothing.
- Q: Is the Prep tab's readiness card left out or shown as a placeholder until M4? → A: Shown as a
  placeholder card, like the Research tab and History's Trends tab, so the wireframe's structure
  stays visible.

## User Scenarios & Testing *(mandatory)*

The user prepares for several roles at once. Until now every mock was generic: a level on the
app's scale, a type, a persona. A real interview loop is specific: a company with its own level,
a job description that stresses some topics, and rounds with a date and a format. This feature
lets the person practice *for* a role: the mock starts at that role's level, picks the questions
closest to what the job description stresses, tells the interviewer which company and round it
is, and keeps the session with the role so they can see how prep for that role is going.

### User Story 1 - Practice for a role from Practice (Priority: P1)

On Practice, All options, the person sees "Practice for" with "General" selected and one choice
per active role ("Northwind Robotics · Senior EM"). They pick a role. The form fills itself in:
the level becomes the role's mapped level (with a note when that level is only suggested, linking
to the role page to confirm it), the type follows the role's next upcoming round, the interviewer
persona follows the round when its name says who interviews, and a "Round" choice lists the role's
upcoming rounds. A line says what is sent to the interviewer for this role. They can still change
every field, then start. The session runs as before.

**Why this priority**: This is the core of the feature; everything else feeds it or reports on it.

**Independent Test**: With one role whose level is confirmed and whose next round names a type,
pick the role and check the level, type, persona and round are preselected; start and check the
saved session names the role and the round.

**Acceptance Scenarios**:

1. **Given** a role with a confirmed level Senior EM and an upcoming round "Onsite: behavioral
   (values), people management", **When** the person picks the role, **Then** the level is
   Senior EM, the type is Behavioral and the round is that onsite round.
2. **Given** a role whose level is only suggested, **When** it is picked, **Then** the suggested
   level is selected and a note says it is not confirmed, with a link to the role page.
3. **Given** a role with no mapped level, **When** it is picked, **Then** the level stays on the
   role's track and a note says no level is set yet, with a link to the role page.
4. **Given** a role is picked, **When** the person changes the level or type by hand and starts,
   **Then** the session uses their choices and still records the role.
5. **Given** "General" is selected, **When** the person starts, **Then** nothing about any role
   is sent and the session records no role (unchanged generic practice).

---

### User Story 2 - Job description themes, confirmed by the person (Priority: P1)

On a role's Prep tab the person sees "Themes from the job description". When the role has a job
description and no themes yet, a button "Extract themes" says where the text goes (the provider
of the Extraction job) and sends only the job description, company and title. The answer shows up
to eight themes, each with a short name, a few keywords and the exact quote from the job
description it rests on, marked "Suggested". The person confirms them as they are, or edits them
(rename, change keywords, remove one, add their own) and saves, which confirms them. Only
confirmed themes steer practice. When the job description changes later, the themes are marked as
out of date and "Extract again" is offered; nothing is re-extracted on its own.

**Why this priority**: Themes are what makes a role mock different from a generic one, and they
must be the person's call (constitution VI).

**Independent Test**: With the fake extraction answer, extract themes for a role, see the quotes,
confirm, and check the themes file holds the confirmed themes with the provider and model used.

**Acceptance Scenarios**:

1. **Given** a role with a job description and no themes, **When** the person presses "Extract
   themes", **Then** suggested themes appear, each with its quote, and the themes file records the
   provider, model and effort used and when.
2. **Given** a theme whose quote is not in the job description, **When** the answer arrives,
   **Then** that theme is left out and the screen says how many were left out.
3. **Given** suggested themes, **When** the person presses "Confirm themes", **Then** they are
   marked confirmed.
4. **Given** themes, **When** the person edits one, removes one, adds one and saves, **Then** the
   saved themes are exactly what the screen showed and are confirmed; the added one has no quote
   and is marked as theirs.
5. **Given** confirmed themes, **When** the job description is edited, **Then** the Prep tab marks
   the themes out of date and offers "Extract again"; until then the old confirmed themes still
   steer practice.
6. **Given** a role with no job description, **Then** the card says to add one, with a link to edit
   the role, and offers no extraction.
7. **Given** the extraction fails, **Then** an alert gives the plain reason and "Try again", and
   nothing is written.

---

### User Story 3 - Questions and interviewer tailored to the role (Priority: P1)

When a session is for a role, the questions are chosen with the role in mind: among the questions
the chosen source offers, those that match the confirmed themes come first, and never-practiced
ones come before practiced ones among equally matching questions. The interviewer is told the
company, the title, the level, the confirmed themes and the round, so it can frame questions and
follow-ups the way that company would. Nothing else from the person's library is sent.

**Why this priority**: Without it, "Practice for" would only change labels.

**Independent Test**: With two candidate questions, one tagged with a theme keyword, start a
one-question role session and check the tagged one is asked; check the interviewer's system prompt
holds the role context and no other role data.

**Acceptance Scenarios**:

1. **Given** confirmed themes with the keyword "incident" and two questions in the category, one
   tagged "incident", **When** a one-question session for the role starts, **Then** the tagged
   question is asked even if it was practiced before and the other was not.
2. **Given** a role session, **Then** the interviewer's system prompt names the company, title,
   level, confirmed themes and round, and does not contain the job description text, notes,
   contacts or anything from inbox items.
3. **Given** a role with only suggested (unconfirmed) themes, **Then** no theme is sent and
   selection uses no theme weighting.
4. **Given** the same questions, practice record and themes, **Then** the order of tied questions
   still follows the existing shuffle, and the theme score itself is the same every time.

---

### User Story 4 - See role practice on the role page, the timeline and History (Priority: P2)

The Prep tab lists the role's upcoming rounds, each with the interview type it suggests and a
"Practice this round" link that opens Practice prefilled for that role and round. Below, "Recent
sessions" lists the role's last five sessions with date, type, round and hiring signal (or "Not
graded"), each linking to the session, with "See all in History". When a session for a role ends,
the role's timeline gains "Practiced <round or type>". History has a "Role" filter. A readiness
card says readiness by round arrives with the plan in M4.

**Why this priority**: It closes the loop for the person, but practice works without it.

**Independent Test**: End a role session, then check the Prep tab's recent sessions, the
timeline event and History filtered by that role.

**Acceptance Scenarios**:

1. **Given** a role with two upcoming rounds, **Then** the Prep tab lists both by date with their
   suggested type, and "Practice this round" opens Practice with the role and that round selected.
2. **Given** a role session ends after at least one answer, **Then** the role's timeline gains
   "Practiced <round> (<type> mock)" (or "Practiced a <type> mock" without a round), linking to
   the session.
3. **Given** a role session ends before any answer, **Then** no timeline event is added.
4. **Given** sessions for two roles and one generic, **When** History is filtered by one role,
   **Then** only that role's sessions show; each row says which role it was for.
5. **Given** a graded role session, **Then** the Prep tab's recent sessions show its signal.

### Edge Cases

- A role is archived or closed after a session: the session keeps its role; History still filters
  by it (the filter lists every role found in sessions); Practice no longer offers it.
- The role folder is deleted by hand: sessions keep `role: <slug>`, History shows the slug as its
  name; starting a session for a missing role is refused, naming the role field.
- The round named in a link no longer exists (renamed or done): the role is still selected and the
  round falls back to "No specific round".
- A round's name names no known type, or only a type not available yet (system design, coding):
  the type stays as it was; the Prep tab shows "Type not known" or the type with "Coming in M7".
- The themes file is edited by hand and becomes invalid: the Prep tab shows the problem naming the
  file and field, and practice runs as if there were no themes.
- The job description is removed after themes were extracted: themes stay, marked out of date,
  and "Extract again" is unavailable until a job description is added.
- No library folder: Practice offers only "General"; the Prep tab is not reachable (no roles).
- A role session's level is changed by hand to another track's level: allowed; grading uses the
  session's level (what the person chose).

## Requirements *(mandatory)*

### Functional Requirements

**Practice for**

- **FR-001**: The Practice "All options" form MUST offer "Practice for" with "General" (default)
  and one choice per role that is not archived and not closed, labelled "<company> · <level name>"
  (or "<company> · <title>" without a mapped level).
- **FR-002**: Picking a role MUST select its mapped level (confirmed or suggested). A suggested
  level MUST be marked "Suggested level, not confirmed" with a link to the role page; a role with no
  level MUST keep a level of its track and say so with the same link.
- **FR-003**: Picking a role MUST offer a "Round" choice: "No specific round" and the role's
  upcoming rounds (not done; dated today or later, or undated), with the next upcoming round
  selected when one exists.
- **FR-004**: The selected round MUST preselect the interview type when its name names an
  available type, and the interviewer persona when its name names a persona. Names are matched
  against data, not code lists: a type matches when its name, its id or a word of its optional
  `rounds` list in the taxonomy starts a word of the round name (earliest match wins, types not
  available yet are skipped); a persona matches when its name appears in the round name.
- **FR-005**: Every preselected value MUST stay editable; the person's later choices win.
- **FR-006**: With a role selected, the form MUST say what is sent to the interviewer for it:
  "the company, title, level, confirmed themes and round of this role".
- **FR-007**: Practice MUST accept `?role=<slug>&round=<name>` to open with that role (and round)
  selected; an unknown round leaves the role selected with no specific round.
- **FR-008**: Starting a session for a role that does not exist, is archived or is closed MUST be
  refused with a message naming the role field.

**Themes**

- **FR-009**: The Prep tab MUST show a "Themes from the job description" card. With a job
  description and no themes it offers "Extract themes" and names the provider, model and effort of
  the Extraction job and what is sent (company, title and job description).
- **FR-010**: Extraction MUST be one structured call of the `extraction` job with prompt files in
  `prompts/extraction/`, run only when the person presses the button.
- **FR-011**: Each theme MUST have a name (at most 60 characters), one to six keywords (each at
  most 40 characters) and a quote; a theme whose quote is not found in the job description (the
  shared quote rule) MUST be dropped and counted. At most eight themes are kept.
- **FR-012**: Themes MUST be saved in `roles/<slug>/themes.yaml` with their status (suggested or
  confirmed), the provider, model and effort used, when they were extracted, and a fingerprint of
  the job description they came from.
- **FR-013**: The person MUST be able to confirm suggested themes, and to edit names and keywords,
  remove themes and add their own (no quote), saving which confirms the list. Themes the person
  added or renamed are marked as theirs.
- **FR-014**: When the role's job description no longer matches the fingerprint, the themes MUST
  be shown as out of date with "Extract again"; no extraction runs on its own. Extracting again
  replaces the themes with new suggested ones.
- **FR-015**: Extraction failures MUST show the plain message with "Try again" and write nothing.

**Selection and interviewer**

- **FR-016**: For a role session, the planned questions MUST be ordered by a theme score
  (highest first), then never practiced before practiced, then the existing shuffle. The theme
  score of a question is, summed over the confirmed themes, 3 when a theme phrase matches one of the
  question's tags, else 2 when it matches the question's subcategory name or keywords, else 1 when
  it matches the question's title or text, else 0. A theme's phrases are its name and keywords; a
  phrase matches when it starts a word of the normalized text. The round's type selects the
  category, as the type does for every session.
- **FR-017**: Generic sessions and role sessions with no confirmed themes MUST keep the existing
  order (never practiced first, then shuffled).
- **FR-018**: The interviewer system prompt MUST receive a role-context variable rendered from a
  prompt file, holding the company, title, the company's level name, the session's level, the
  confirmed themes (name and keywords) and the round; for General it is empty. No other role field
  and nothing from inbox items, stories or personal documents is sent.

**Recording and reporting**

- **FR-019**: A role session's file MUST record `role: <slug>` and, when chosen, `round: <name>`;
  reading a session back restores both into the setup so "Practice again" keeps them.
- **FR-020**: Grading MUST use the session's level, which for a role session is the role's level
  unless the person changed it.
- **FR-021**: When a role session ends (completed or ended early) with at least one answer, the
  role's timeline MUST gain a `practiced` event with the session id, the type and the round, shown
  as "Practiced <round> (<type> mock)" or "Practiced a <type> mock", linking to the session.
  Failing to write it MUST NOT fail the session.
- **FR-022**: History MUST offer a "Role" filter (`?role=<slug>`) listing the roles present in
  sessions, and each row of a role session MUST name the role's company.
- **FR-023**: The Prep tab MUST show the role's upcoming rounds (date, name, suggested type or "Type
  not known") with "Practice this round", a "Practice for <company>" action, and "Recent sessions":
  the role's last five sessions with date, type, round and signal tag, plus "See all in History".
- **FR-024**: The Prep tab MUST show a readiness card placeholder: "Readiness by round arrives with
  your prep plan in M4."
- **FR-025**: All new controls MUST be keyboard and screen-reader accessible and work at 360 px.

### Key Entities

- **Role themes**: per role, a status (suggested, confirmed), the extraction setting used, the
  extraction time, the job description fingerprint, the confirmation time, and the list of themes
  (name, keywords, quote or none, set by AI or the person).
- **Role practice choice**: in a practice setup, the role slug and optionally the round name.
- **Practiced event**: a role timeline event with the session id, type and round.
- **History entry role**: the role a session was for (slug and display name).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From a role's Prep tab, a person starts a mock for an upcoming round in two actions
  ("Practice this round", then "Start interview"), with level, type and round already right.
- **SC-002**: 100% of themes shown carry an exact quote from the job description or are marked as
  the person's own.
- **SC-003**: The same role, themes, questions and practice record always produce the same theme
  scores; the formula is written down in the decision log.
- **SC-004**: Every role session appears in History under that role's filter and on the role's
  timeline within the same screen refresh after it ends.
- **SC-005**: Nothing outside the stated role fields and confirmed themes leaves the machine for a
  role mock (checked by a test on the prompt sent).

## Assumptions

- Values, research and personas built from research (wireframe note 7) arrive with company
  research in M6; "must-haves" from the job description (role note 4) are not extracted here.
- Readiness bars, overlay items and plan counting are M4; the Prep tab shows a placeholder.
- "Active roles" are roles neither archived nor closed.
- Rounds are the role's existing `rounds` entries (name, date, done); their type comes from the
  name only.
- The `extraction` job's provider, model and effort apply to theme extraction; no new AI job.
