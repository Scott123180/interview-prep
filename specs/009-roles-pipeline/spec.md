# Feature Specification: Roles pipeline

**Feature Branch**: `009-roles-pipeline`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 009-roles-pipeline (roadmap M3, first feature): role files,
the Roles board with stages, role detail (Overview and Timeline), level scale calibration
(AI-suggested with evidence, user-confirmed). Screens: `roles` and `role`. Role data lives in
`roles/<slug>/role.yaml` and an append-only `roles/<slug>/timeline.jsonl`, validated at load and
indexed from the files so hand edits show. Moving a card changes the stage and appends a timeline
event; create, edit and archive. 'Suggest level' makes one structured AI call (company level name,
title, job description, the app's scale) returning a level, a confidence and evidence with
sources; the user confirms or picks another level, recorded in role.yaml and the timeline. No web
research (M6). One headless E2E journey and gate screenshots of Roles and a role detail."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Which AI job does "Suggest level" run under: an existing job (extraction at low effort, or
  planner at high) or a new one? → A: A new `calibration` job ("Level calibration" in Settings),
  default `claude-opus-5-5` at `medium` effort. Level mapping is a judgment call (more than
  extraction's low effort, far less than planning), runs rarely, and a separate row lets the user
  tune it without touching import or the plan.
- Q: Does "Add role" open a form here, or go to the inbox as the wireframe says (note 1)? → A: It
  opens an Add role form in this feature; the inbox (feature 010) adds "create from a job
  description" and suggested stage changes later. The board must work before the inbox exists.
- Q: Are the Research and Prep tabs shown before they are built, or left out? → A: Shown, each
  with a "Coming in M6" (Research) or "Coming in M3" (Prep, feature 011) placeholder, like
  History's Trends tab in 008; the wireframe's four-tab structure stays visible.
- Q: Which stages does the board use? → A: The wireframe's six, in order: researching, applied,
  screening, interviewing, offer, closed. Interview rounds (screen, onsite) are rounds on the
  role, not stages.
- Q: Can a role be deleted from the app, or only archived? → A: Archive and restore only; the
  files stay (history is kept forever, D-006). Deleting the role folder by hand removes it (the
  index follows the files).

## User Scenarios & Testing *(mandatory)*

The user is the person preparing for interviews, often for several roles at once, sometimes as an
engineering manager (EM) and sometimes as an individual contributor (IC). Until now the app only
knew generic levels. This feature lets them record each role they are pursuing, see all of them
as a pipeline, keep each role's story as a timeline, and map the company's level name ("M2",
"L6", "EM II") onto the app's own level scale with the AI's help, always confirmed by them.

### User Story 1 - Add roles and see them as a pipeline (Priority: P1)

The person opens Roles and sees a board with one lane per stage: Researching, Applied, Screening,
Interviewing, Offer, Closed. They press "Add role", fill in the company, the title, the track (EM
or IC) and optionally the company's level name, the job description text, the dates and notes, and
save. The new role appears as a card in its lane showing the company, the title, the company's
level name and its mapping on the app's scale (or that it is not mapped yet) and the next date.

**Why this priority**: Without roles there is nothing to calibrate or track; the board is the
entry point of the whole milestone.

**Independent Test**: Start with an empty library, add two roles in different stages, check both
cards and their lanes, then check `roles/<slug>/role.yaml` exists for each.

**Acceptance Scenarios**:

1. **Given** no roles, **When** the person opens Roles, **Then** the six lanes show, empty, with a
   prompt to add the first role.
2. **Given** the Add role form with company, title and track filled in, **When** they save,
   **Then** the role is written to `roles/<slug>/role.yaml`, a "created" event is written to its
   timeline, and its card appears in the chosen stage's lane (Researching by default).
3. **Given** a form missing the company or the title, **When** they save, **Then** nothing is
   written and the missing fields are named next to them.
4. **Given** a role with their level name "M2" mapped to Senior EM and confirmed, **When** its card
   shows, **Then** it reads "M2 → Senior EM ✓"; when only suggested, it reads "M2 → Senior EM ·
   unconfirmed"; when not mapped, it shows the level name alone (or nothing when none was given).
5. **Given** a role with a next date (for example an onsite on Jan 14), **When** its card shows,
   **Then** the card shows that date and its label.

---

### User Story 2 - Move a role through the stages (Priority: P1)

As things progress the person moves a card to the next stage, by dragging it to another lane or by
choosing the stage from a select on the card (keyboard friendly). The role's stage changes, and its
timeline records the move with the date.

**Why this priority**: Tracking where each role stands is the board's purpose.

**Independent Test**: Move a role from Applied to Screening using only the keyboard, check the
card's new lane, the stage in `role.yaml` and the new timeline event.

**Acceptance Scenarios**:

1. **Given** a role in Applied, **When** the person picks "Screening" from its stage select,
   **Then** the card moves to the Screening lane, `role.yaml` records the new stage, and a
   "stage changed: Applied → Screening" event is appended to the timeline.
2. **Given** a pointer, **When** the person drags a card onto another lane, **Then** the same
   change and event happen.
3. **Given** a role moved to Closed, **When** the card shows, **Then** it is shown dimmed, keeps
   its history, and shows its one-line lesson when one is recorded.
4. **Given** a stage change, **When** it is saved, **Then** a status message announces it for
   screen readers.

---

### User Story 3 - Read and keep a role's timeline (Priority: P1)

The person opens a role and goes to its Timeline tab. It lists every event of the role with its
date: created, stage changes, level suggestions and confirmations, interviews and notes. They type
a note ("HM call: cares about on-call health") into "Add a note" and it is added to the timeline.

**Why this priority**: The timeline is the role's memory and the proof that the board's moves were
recorded.

**Independent Test**: Create a role, move it twice, add a note, and check the timeline lists the
four events in date order with their text, and that `timeline.jsonl` holds four lines.

**Acceptance Scenarios**:

1. **Given** a role with events, **When** the person opens the Timeline tab, **Then** each event
   shows its date and a readable sentence, oldest first, with the newest at the bottom next to
   "Add a note".
2. **Given** a note typed into "Add a note", **When** the person submits it, **Then** a note event
   is appended to `timeline.jsonl` and shows at once.
3. **Given** a blank note, **When** submitted, **Then** nothing is added.

---

### User Story 4 - Calibrate the role's level with the AI's suggestion (Priority: P1)

On the role's Overview, the Level card shows their title and level name and the app's scale for
the role's track (EM → Senior EM → Director → Sr Director, or Senior → Staff → Senior Staff →
Principal). The person presses "Suggest level". The app asks the AI once, sending only what they
entered for this role (company, title, track, the company's level name, the job description text)
and the app's scale. The answer shows as a suggestion: the level highlighted on the scale, a
confidence (low, medium or high), and the evidence, each item with its source. The person presses
"Confirm" to accept it, or "Change" to pick another level and confirm that. The confirmed level is
saved in the role file and recorded on the timeline; the card on the board now shows the check
mark.

**Why this priority**: The confirmed level sets the grading bar for this role's mocks (feature
011); the constitution requires inferences to show their source and be confirmed.

**Independent Test**: With the fake AI scripted to answer Senior EM with high confidence and two
evidence items, press Suggest level, check the suggestion and evidence, confirm, and check
`role.yaml` and the timeline.

**Acceptance Scenarios**:

1. **Given** a role with a title and level name, **When** the person presses "Suggest level",
   **Then** a busy state shows, and when the answer arrives the suggested level is highlighted on
   the scale, marked "Suggested", with its confidence and every evidence item with its source.
2. **Given** a suggestion, **When** it is shown, **Then** it is already saved on the role as
   "suggested" (with its evidence) and a "level suggested" event is on the timeline, so it
   survives a reload; it does not count as the role's level until confirmed.
3. **Given** a suggestion, **When** the person presses "Confirm", **Then** the level becomes
   "confirmed" in `role.yaml`, a "level confirmed" event is appended, and the card shows "→
   <level> ✓".
4. **Given** a suggestion they disagree with, **When** they press "Change", pick another level
   from the scale and confirm, **Then** that level is stored as confirmed (marked as chosen by them,
   with the earlier evidence kept for reference) and the timeline records it.
5. **Given** no suggestion at all, **When** the person picks a level by hand and confirms, **Then**
   it is stored as confirmed without evidence ("set by you").
6. **Given** the AI fails (not installed, signed out, usage limit, timeout, unusable answer),
   **When** the person presses "Suggest level", **Then** the card shows the plain message for that
   failure and a "Try again" action, nothing on the role changes, and no other provider or model is
   tried.
7. **Given** a confirmed level, **When** the person asks for a new suggestion, **Then** the new
   suggestion is shown next to the confirmed level and the confirmed level stays in effect until
   they confirm the new one.
8. **Given** the Level card, **When** it shows, **Then** it says what is sent to the AI (the role's
   company, title, level name and job description, plus the app's scale) and that nothing is
   looked up on the web.

---

### User Story 5 - Keep a role's details and edit or archive it (Priority: P2)

The Overview also shows the interview process the person entered (rounds with optional dates and
whether done), the job description they pasted, the people (name, what they are to this role,
optional email), links and notes. An Edit action opens the same form as Add role, prefilled. An
Archive action removes the role from the board without deleting its files; archived roles can be
shown and restored.

**Why this priority**: The details make the role useful later (practice for a role in 011, the
inbox in 010), but the board and calibration work without them.

**Independent Test**: Edit a role's title and add a round and a contact, check the Overview and
`role.yaml`; archive it, check it leaves the board and comes back with "Show archived" and
"Restore".

**Acceptance Scenarios**:

1. **Given** a role, **When** the person edits its fields and saves, **Then** `role.yaml` is
   rewritten with the changes, the slug (folder name) stays the same, and the Overview shows them.
2. **Given** an edit that changes the track or the company's level name, **When** saved, **Then**
   a level that no longer fits the track is cleared, and a suggestion based on the old level name
   is marked stale on the Level card.
3. **Given** rounds with dates, **When** the role shows, **Then** the Overview lists them in date
   order with done ones checked, and the next upcoming one is the card's next date unless a next
   date was set by hand.
4. **Given** a role, **When** the person archives it and confirms, **Then** it leaves the board,
   `role.yaml` records it as archived, and an "archived" event is appended; "Show archived" lists it
   with "Restore".

---

### User Story 6 - Roles follow the files (Priority: P2)

The person edits `role.yaml` by hand, appends a line to `timeline.jsonl`, copies a role folder in
from another machine, or deletes one. The next time they open Roles or the role, the change shows
without restarting the app. A role file that does not validate is listed in a notice naming the
file and the field; a bad timeline line is skipped and named.

**Why this priority**: Files are the source of truth (constitution IV).

**Independent Test**: Load Roles, then change a stage in `role.yaml` by hand, add a role folder and
break a third role's YAML; reload and check all three.

**Acceptance Scenarios**:

1. **Given** a hand edit to `role.yaml`, **When** Roles is loaded again, **Then** the card reflects
   it.
2. **Given** a role folder added or removed outside the app, **When** Roles is loaded again,
   **Then** the card appears or disappears.
3. **Given** a `role.yaml` that does not validate, **When** Roles loads, **Then** the role is left
   off the board and a notice names the file and the field.
4. **Given** a timeline line that is not a valid event, **When** the timeline shows, **Then** the
   other events show and a notice names the file and line number.

---

### Edge Cases

- No library folder chosen: Roles says roles are saved in the library and links to Settings; Add
  role is disabled.
- Two roles with the same company and title: the second gets a numbered slug
  (`northwind-senior-em-2`); slugs never change after creation.
- A role id in the address that does not exist: the role page says it was not found and links back
  to Roles.
- Moving a card to the stage it is already in: nothing is written.
- A stage change written while the file was edited by hand: the change applies to the file as it
  is now on disk (read, change, write), so hand edits are kept.
- The AI suggests a level that is not on the role's track or not on the scale: treated as an
  unusable answer (typed failure), nothing saved.
- The scale is replaced by a library `scale.yaml` and a role's level id no longer exists: the card
  shows the stored id as unknown and the Level card asks to pick again.
- A role with no level name and no job description: Suggest level still works from the company,
  title and track (always present), and the Level card notes that the suggestion rests on the
  title alone, which usually means low confidence.
- A very long job description: accepted up to 50,000 characters; longer is refused with a message.
- Timeline with no events (hand-made role folder): the Timeline tab says there is nothing yet.
- Research and Prep tabs: shown, and each says which milestone brings it.
- Dragging is not possible on touch or with a keyboard: the stage select is always there.

## Requirements *(mandatory)*

### Functional Requirements

**Files and index**

- **FR-001**: Each role MUST be stored as `roles/<slug>/role.yaml` in the library folder, holding
  company, title, track (em or ic), the company's level name, the level mapping (level id, status
  suggested or confirmed, how it was set, confidence, evidence with sources, when), stage, applied
  date, next date with label, rounds (name, optional date, done), contacts (name, relation,
  optional email), links (label, address), job description text, notes, lesson, archived flag, and
  created/updated times.
- **FR-002**: Each role's events MUST be stored in `roles/<slug>/timeline.jsonl`, one JSON event
  per line, appended and never rewritten by the app. Event kinds: created, stage changed, note,
  level suggested, level confirmed, edited, archived, restored.
- **FR-003**: Both files MUST be validated at load time; errors MUST name the file and the field
  (or the line number for the timeline).
- **FR-004**: The role list MUST be rebuilt from the files and reflect added, removed and edited
  files on every read, without restarting the app; nothing else is stored.
- **FR-005**: Every write of `role.yaml` MUST be atomic and MUST start from the file as it is on
  disk at that moment.
- **FR-006**: The slug MUST be made from company and title, be unique in the library, and never
  change.

**Roles board**

- **FR-007**: Roles MUST show six lanes in order: Researching, Applied, Screening, Interviewing,
  Offer, Closed, each with its count, and the number of active and closed roles in the header.
- **FR-008**: Each card MUST show company, title, the company's level name → the mapped level name
  with its status (✓ confirmed, "unconfirmed" suggested), the next date with its label, and link to
  the role page; Closed cards are dimmed and show the lesson when present.
- **FR-009**: Each card MUST have a labeled stage select; cards MUST also be draggable between
  lanes with a pointer. Both MUST save the stage and append a stage-changed event.
- **FR-010**: The primary action of Roles MUST be "Add role", opening a form with company, title,
  track, the company's level name, stage, applied date, next date and label, job description text
  and notes; company, title and track are required.
- **FR-011**: Roles MUST hide archived roles and offer "Show archived", which lists them with
  "Restore".

**Role page**

- **FR-012**: The role page MUST show company, title, stage and the next date, a link back to
  Roles, Edit and Archive actions, and tabs Overview, Research, Prep and Timeline; Research and
  Prep MUST say which milestone brings them (M6 and M3).
- **FR-013**: Overview MUST show the Level card, the interview process (rounds), the job
  description text, people, links and notes, each with an empty state.
- **FR-014**: Timeline MUST list events oldest first with their local date and a readable sentence,
  and offer "Add a note" that appends a note event.

**Level calibration**

- **FR-015**: The Level card MUST show their title and level name, the app scale for the role's
  track with the current level highlighted, its status, confidence and evidence with sources, and
  what it means ("Mocks for this role are graded at <level>" once confirmed).
- **FR-016**: "Suggest level" MUST make exactly one structured AI request through the app's AI
  layer, with the role's company, title, track, the company's level name and job description text
  and the app's scale for that track, and nothing else; no web access.
- **FR-017**: The answer MUST hold a level id on the role's track, a confidence (low, medium,
  high), a one-sentence rationale, and one to six evidence items each with a source (job
  description, level name, title, company ladder knowledge) and the text it rests on; an answer that
  breaks these rules MUST be treated as an unusable-answer failure.
- **FR-018**: A valid answer MUST be saved on the role as a suggestion and recorded as a
  level-suggested event; it MUST NOT replace a confirmed level until the person confirms it.
- **FR-019**: The person MUST be able to confirm the suggestion, or pick any level of the role's
  track and confirm it; confirmation MUST be saved in `role.yaml` (status confirmed, set by AI or by
  them) and recorded as a level-confirmed event.
- **FR-020**: AI failures MUST show the typed failure's plain message with "Try again"; no other
  provider or model may be tried and the role MUST NOT change.
- **FR-021**: The calibration request MUST use its own AI job ("Level calibration") with its
  provider, model and effort set in the AI configuration and shown in Settings, and its prompts in
  files.

**Accessibility and screenshots**

- **FR-022**: Roles and the role page MUST be keyboard and screen-reader usable (labeled controls,
  lanes as labeled regions with lists, tabs, visible focus, status messages announced) and work at
  360 px wide, with one primary action per screen.
- **FR-023**: The milestone screenshot run MUST capture Roles and a role page from fixture roles
  without any AI call.

### Key Entities

- **Role**: one opportunity: slug, company, title, track, the company's level name, level mapping,
  stage, dates, rounds, contacts, links, job description, notes, lesson, archived.
- **Level mapping**: level id on the role's track, status (suggested or confirmed), set by (ai or
  you), confidence, rationale, evidence items (source and text), time.
- **Calibration suggestion**: the AI's answer before it is saved: level, confidence, rationale,
  evidence.
- **Timeline event**: time, kind, and the kind's data (stage from/to, note text, level and
  confidence, changed fields).
- **Stage**: one of researching, applied, screening, interviewing, offer, closed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new role is on the board in under one minute from pressing "Add role".
- **SC-002**: Moving a role to another stage takes one action, and the timeline shows the move in
  100% of cases.
- **SC-003**: Every suggested level is shown with at least one evidence item and its source, and
  no level becomes confirmed without the person's action.
- **SC-004**: A hand edit to a role file shows on the next load of Roles in 100% of cases, without
  restarting the app.
- **SC-005**: With 100 roles in the library, Roles loads in under 1 second.
- **SC-006**: The M3 gate screenshot run produces Roles and role detail images with real-looking
  data and no AI call.

## Assumptions

- "Add role" opens a form in this feature; creating a role from a pasted job description is
  feature 010 (inbox), and so are inbox-suggested stage changes.
- The Foundation strip above the board (M4), Compare offers (M8), readiness bars (M4), research
  status on cards (M6), the Research tab (M6) and the Prep tab (011) are out of scope; the tabs
  show placeholders.
- The job description is kept as pasted text; distilling it into themes and must-haves is a later
  feature (010/011).
- Rounds, contacts and links are entered by hand here; the inbox (010) will suggest them.
- The person's local time zone is the server's.
