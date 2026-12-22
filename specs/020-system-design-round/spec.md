# Feature Specification: System design round

**Feature Branch**: `020-system-design-round`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 020-system-design-round (milestone M7, roadmap row: Phase
tracker, notes, Excalidraw diagram serialized to text for the interviewer and grader, design rubric;
screen live-system-design). A live system design round in the existing practice session (006): one
design question, a phase tracker with timeboxes, a real drawing canvas (embedded, lazy-loaded,
working fully offline with bundled fonts), a Markdown notes panel, the streamed interviewer (voice
from 016/017 if on). The model never sees pixels: the diagram is serialized to compact text. Each
user turn snapshots the diagram text and notes and sends them to the interviewer only when changed.
The interviewer knows the current phase, its timebox and the diagram text, steers phases, and may
suggest moving on; the user advances phases. Timer per phase and overall. The scene, the notes, the
latest diagram text and the phase timeline are saved with the session. A seed system design rubric
(seven dimensions, level-anchored for EM and IC). The grader gets the transcript, final diagram
text, notes and phase timeline; the report adds a per-phase review and diagram-specific comments.
History shows the final diagram read-only next to the transcript. System design becomes available
in Practice. Out of scope: coding round (021), multi-round loops (023), PNG snapshots for the
model, collaboration, images on the canvas."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-322 to D-326).

- Q: Does the phase tracker use the wireframe's seven phases (API and Data model apart) or six
  phases with "API and data model" combined? → A: The wireframe's seven labels and timeboxes
  (Requirements 5, Estimates 5, API 5, Data model 5, High-level design 10, Deep dive 10, Wrap-up 5;
  45 minutes), scaled to the session's minutes.
- Q: Does History show the final diagram with the canvas in read-only view mode or as a static
  picture exported when the session ends? → A: The canvas in view mode, loaded only on that page,
  reading `diagram.excalidraw`: no extra file, hand edits show, and nothing depends on the browser
  exporting a picture at the end.
- Q: When the interviewer suggests moving to the next phase, does the phase change by itself or
  only when the person accepts? → A: Only when the person presses Move on (constitution VI: an AI
  inference is a suggestion); the suggestion clears on any phase change or the next answer.
- Q: Is the diagram sent inside each answer request, or saved first and read by the app when the
  answer arrives? → A: Saved first: the screen flushes its pending diagram and notes save before it
  sends the answer, and the app snapshots the saved state for that turn (one save path, answers stay
  small, and a reload loses nothing).
- Q: Do system design sessions keep the private scratchpad beside the shared notes? → A: No. The
  notes panel replaces the scratchpad on this screen (the wireframe shows only Notes), and it says
  clearly that the notes go to the interviewer and the grader.

## User Scenarios & Testing *(mandatory)*

System design rounds are a large part of senior engineering and engineering manager loops, and
today Practice says "Coming in M7" for them. In a real round the candidate talks through a design
on a whiteboard while the interviewer probes: requirements first, then numbers, the API and data
model, a high-level design, a deep dive and a wrap-up, each in rough timeboxes. This feature gives
the person that round: a design question, a drawing surface where they really drag boxes and
arrows, a notes panel for requirements and numbers, a phase tracker with timers, and an AI
interviewer that reads what they drew (as text, never as a picture), keeps them on schedule, and
asks about their actual components. Afterwards the grade uses a system design rubric and comments
on each phase and on the diagram itself, and History shows the drawing beside the transcript.

### User Story 1 - Run a live system design round with a real diagram (Priority: P1)

The person picks System design in Practice (or presses Practice this question on a system design
question) and starts. The live screen shows the question, the phase tracker, a drawing canvas,
the notes panel and the interviewer pane. The interviewer greets them and asks the design
question, starting with requirements. The person answers by typing or by voice, draws components
and arrows on the canvas and writes notes. With each answer, the interviewer gets a short text
description of the diagram ("Components: Client; API server … Connections: Client → API server")
and the notes, but only when they changed since its last turn, and asks about what is there.

**Why this priority**: The drawing and the interviewer reading it are the round. Without them it
is a behavioral chat about a design.

**Independent Test**: Start a system design session with the fake provider, draw two labeled boxes
and an arrow between them, send an answer, and see the interviewer's reply name both components;
the session folder holds the diagram file, the notes file and the diagram text in `session.md`.

**Acceptance Scenarios**:

1. **Given** Practice with System design chosen, **When** the person starts the interview, **Then**
   the live system design screen opens with the question, the seven phases, an empty canvas, an
   empty notes panel and the interviewer's opening turn streaming.
2. **Given** the person drew "Client" and "API server" boxes joined by an arrow, **When** they send
   an answer, **Then** the message to the interviewer contains "Components: Client; API server" and
   "Client → API server", and the canvas state is saved in the session folder.
3. **Given** the diagram and the notes did not change since the last answer, **When** the person
   sends another answer, **Then** neither is sent to the interviewer again.
4. **Given** the person moved a box without changing labels or arrows, **When** they send an
   answer, **Then** the diagram is not sent again (its text form is unchanged).
5. **Given** the screen, **When** the person opens "What the interviewer sees", **Then** it shows
   the current text form of the diagram, updated as they draw.
6. **Given** the person reloads the page mid-session, **When** the screen returns, **Then** the
   canvas, notes, phase and transcript are as they left them.
7. **Given** voice answers or the interviewer voice are on (016, 017), **When** the round runs,
   **Then** the compact voice bar records and speaks exactly as on the behavioral screen.
8. **Given** no network connection, **When** the canvas loads, **Then** it draws with its bundled
   fonts and makes no request outside the computer.

---

### User Story 2 - Phases, timeboxes and timers (Priority: P1)

The phase tracker lists Requirements (5 min), Estimates (5), API (5), Data model (5), High-level
design (10), Deep dive (10) and Wrap-up (5), scaled to the session length. The current phase shows
the time spent against its timebox; the header shows the overall time left. The person moves on by
pressing Next phase or a phase in the list. The interviewer knows the phase and its time, steers
back when the person skips one, and when a phase runs long it suggests moving on; the suggestion
shows as a button the person presses to accept.

**Why this priority**: Time management across phases is what system design rounds grade most
visibly, and the wireframe's first note.

**Independent Test**: In a running session, advance from Requirements to Estimates, check the
tracker marks Requirements done with its time, the session file's timeline records both, and the
next message to the interviewer names Estimates.

**Acceptance Scenarios**:

1. **Given** a new session of 45 minutes, **When** the screen opens, **Then** Requirements is current
   with "0:00 / 5:00" and the other phases show their timeboxes.
2. **Given** Requirements is current, **When** the person presses Next phase, **Then** Requirements
   is done with its time used, Estimates is current, and the change is saved.
3. **Given** Requirements is current, **When** the person presses High-level design in the list,
   **Then** it becomes current and Estimates, API and Data model show as skipped.
4. **Given** a phase over its timebox, **When** the person sends an answer, **Then** the interviewer
   is told the phase is over time and asked to steer to the next phase.
5. **Given** the interviewer suggests moving on, **When** its turn ends, **Then** the screen shows
   "The interviewer suggests moving to <phase>" with a Move on button; pressing it advances the
   phase; sending another answer without pressing dismisses the suggestion.
6. **Given** a 35-minute session, **When** the screen opens, **Then** the timeboxes are scaled to
   35 minutes in the same proportions.
7. **Given** the Wrap-up phase, **When** the interviewer closes, **Then** the session completes as a
   006 session does; when the overall time is up the next answer gets the closing turn.

---

### User Story 3 - Notes panel (Priority: P2)

Beside the canvas, the person types free-form Markdown notes: functional and non-functional
requirements, estimates, decisions. The notes are saved in the session folder as they type and
sent to the interviewer and the grader. The panel says so (unlike the behavioral scratchpad,
these notes are not private).

**Why this priority**: Notes carry requirements and numbers the canvas holds badly; the grader
needs them to judge estimation.

**Independent Test**: Type notes, wait for "Saved", find `notes.md` in the session folder, send an
answer and see the notes in the interviewer's message.

**Acceptance Scenarios**:

1. **Given** the notes panel, **When** the person types, **Then** the notes save automatically and
   the panel shows "Saved".
2. **Given** changed notes, **When** the person sends an answer, **Then** the interviewer gets the
   notes with that answer; unchanged notes are not sent again.
3. **Given** the panel, **When** it shows, **Then** a hint says the notes go to the interviewer and
   the grader.

---

### User Story 4 - Graded with a system design rubric, with phase and diagram feedback (Priority: P1)

When the round ends, the feedback report grades it against the seeded system design rubric
(requirements and scoping, estimation, API and data model, high-level architecture, deep dive and
trade-offs, scalability and reliability, communication), with expectations per level for both
tracks. The grader gets the transcript, the final diagram text, the notes and the phase timeline.
The report adds a phase review (each phase's time used against its timebox and a comment) and
diagram comments that name components ("No cache in front of the KV store").

**Why this priority**: Practice without a calibrated grade does not show the person what to fix.

**Independent Test**: End a system design session with the fake grader and see the report's rubric
name "System design", seven dimension scores, a phase review row per phase and the diagram
comments.

**Acceptance Scenarios**:

1. **Given** an ended system design session with an answer, **When** it is graded, **Then** the
   system design rubric is used and the report shows its seven dimensions.
2. **Given** the grading request, **Then** it contains the final diagram text, the notes and each
   phase with its timebox and time used.
3. **Given** the grade, **Then** the report shows a phase review in phase order (phase, time used /
   timebox, the grader's comment, "Not reached" for phases never visited) and the diagram comments.
4. **Given** a session of another type, **When** it is graded, **Then** nothing about phases or
   diagrams appears in the request or the report.

---

### User Story 5 - The final diagram in History (Priority: P2)

The session page in History shows the final diagram read-only next to the transcript, with the
notes and the diagram's text form.

**Why this priority**: Reviewing what was drawn is part of learning from a round; it depends on
the round existing first.

**Independent Test**: Open a finished system design session in History and see the drawing (not
editable), the notes and the text form.

**Acceptance Scenarios**:

1. **Given** an ended system design session, **When** its History page opens, **Then** the diagram
   is shown read-only with the same shapes and labels as drawn.
2. **Given** a session whose diagram file is missing or unreadable, **When** the page opens, **Then**
   it says the diagram cannot be shown and still shows the transcript, notes and text form.
3. **Given** a session of another type, **Then** no diagram section appears.

---

### Edge Cases

- An empty canvas: the interviewer is told the diagram is empty (once); grading says so.
- An arrow whose end is not attached to a shape: the end is matched to the nearest shape within a
  short distance, else the connection is listed with an unconnected end; arrows unattached at both
  ends are counted.
- A shape with no label that an arrow attaches to gets a stable name ("Unlabeled box 1").
- Text typed on top of a box without being bound to it is used as the box's label.
- Two components with the same label are told apart ("Cache", "Cache (2)").
- A huge diagram: the text form is capped (about 4,000 characters) and ends with how many items
  were left out.
- Images pasted onto the canvas are not supported (the image tool is off); any image element is
  counted as "not read".
- Saving the diagram fails: the screen shows the error; the answer is still sent with the last
  saved diagram.
- A diagram or notes save after the session ended is refused; the read-only view is used instead.
- A diagram file edited by hand into invalid JSON or an invalid shape: reading names the file and
  the problem; the session still opens and grades with the last text form in `session.md`.
- A system design session with a question count length: it plans one question and uses the
  45-minute timeboxes without an overall time limit.
- The person presses a phase that is already done: it becomes current again (time keeps adding to
  it).

## Requirements *(mandatory)*

### Functional Requirements

**Practice and the session**

- **FR-001**: Practice MUST offer System design as an interview type (no longer "Coming in M7"),
  and Practice this question on a system design question MUST prefill it; the session opens the
  live system design screen.
- **FR-002**: A system design session MUST be a 006 practice session (same session folder, file,
  transcript format, statuses, pause, end, history and grading) with exactly one planned design
  question; its default length in Practice is 45 minutes.
- **FR-003**: The session MUST keep its design state: current phase, a timeline of phase changes
  (phase and elapsed time), the latest diagram text, and diagram text snapshots per answer when it
  changed; these live in `session.md` front matter. The scene is saved as
  `sessions/<id>/diagram.excalidraw` (plain JSON) and the notes as `sessions/<id>/notes.md`.

**Canvas and serialization**

- **FR-004**: The live screen MUST embed a drawing canvas with boxes, ellipses, diamonds, arrows,
  lines, text and frames; the image tool and all external links, sharing, collaboration and
  library browsing MUST be off.
- **FR-005**: The canvas code MUST load only when a system design screen or diagram view needs it;
  other screens MUST NOT download it.
- **FR-006**: The canvas MUST work offline: its fonts and assets are served by the app; it MUST make
  no request to another host.
- **FR-007**: The app MUST turn a scene into text deterministically: Components (labeled shapes,
  text bound to a shape or placed inside it), Connections (arrows by their attached ends and labels;
  dashed arrows as ⇢, two-headed as ↔, headless as —), Boundaries (frames, and groups of two or more
  components), Notes on canvas (other free text), and counts of unconnected arrows, unlabeled shapes
  and images; deleted elements are ignored; the text is capped in size.
- **FR-008**: The canvas MUST be saved automatically shortly after changes stop, and the pending
  diagram and notes save MUST finish before an answer is sent (the app snapshots the saved state for
  that turn); saving MUST store the scene without deleted elements or image data.
- **FR-009**: The screen MUST show "What the interviewer sees": the current text form.

**Phases and timers**

- **FR-010**: The phases MUST be Requirements, Estimates, API, Data model, High-level design, Deep
  dive and Wrap-up with timeboxes 5, 5, 5, 5, 10, 10 and 5 minutes for 45 minutes, scaled
  proportionally to the session's minutes.
- **FR-011**: The person MUST be able to advance with Next phase and to make any phase current by
  pressing it; each change is recorded with the elapsed session time (pauses excluded) and saved.
- **FR-012**: The tracker MUST show each phase's state (current, done, skipped, upcoming), its
  timebox, and time used; the current phase's time ticks and is marked when over its timebox. The
  header shows the overall time left as in 006.
- **FR-013**: When the interviewer suggests moving on, the screen MUST show the suggested phase
  with a Move on button; the phase changes only when pressed; the suggestion clears on a phase
  change or the next answer.

**Interviewer**

- **FR-014**: The interviewer MUST use a system design prompt variant (files in
  `prompts/interviewer/`) that knows the phases, their goals and timeboxes, and the turn protocol.
- **FR-015**: Each answer's message MUST include the current phase with time used and timebox,
  the diagram text if it changed since last sent (by hash of the text), and the notes if they
  changed; a restarted conversation (Try again) gets the full diagram and notes again.
- **FR-016**: When the current phase is over its timebox, the instruction MUST ask the interviewer
  to steer to the next phase; in Wrap-up it may close the interview; when the overall time is up
  the next turn MUST be the closing.
- **FR-017**: Interviewer turns MUST stream and may be spoken exactly as in 006/017; answers may be
  typed or spoken exactly as in 016.

**Notes**

- **FR-018**: The notes panel MUST save automatically to `notes.md` (at most 100,000 characters) and
  say the notes go to the interviewer and the grader. On the system design screen it replaces the
  private scratchpad.

**Grading and report**

- **FR-019**: A seed rubric `content/rubrics/system-design.yaml` MUST define the seven dimensions
  with expectations for every level of both tracks; system design sessions use it.
- **FR-020**: The grading request for a system design session MUST include the final diagram text,
  the notes and the phase timeline (timebox and time used per phase); other sessions are unchanged.
- **FR-021**: The grader MAY return a comment per phase and up to six diagram comments; the report
  MUST store and show a phase review in phase order (time used, timebox, comment or "Not reached")
  and the diagram comments.

**History**

- **FR-022**: The History session page MUST show the final diagram read-only (the canvas in view
  mode, loaded only there), the notes and the text form next to the transcript; a missing or
  invalid diagram file shows a message instead of the drawing.

**Quality**

- **FR-023**: The screen MUST be keyboard and screen-reader usable around the canvas (labelled
  regions, phase buttons with state in their names, live timers not announced every second) and
  stack its columns at 360 px.
- **FR-024**: Tests MUST NOT load the canvas library outside the tests that need it.

### Key Entities

- **Design phase**: id, name, base timebox; seven fixed phases in order.
- **Phase timeline entry**: phase id and elapsed milliseconds when it became current.
- **Design state** (per session): current phase, timeline, latest diagram text, snapshots
  (answer number, diagram text), the transient suggested phase.
- **Scene file**: the canvas elements in the canvas tool's own JSON format.
- **Diagram text**: the compact text form of a scene, at most about 4,000 characters.
- **Design review** (in the report): per phase name, timebox and time used in seconds, comment;
  diagram comments.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person can go from Practice to drawing their first component in under 30 seconds.
- **SC-002**: The interviewer's first reply after a diagram change refers to the components that
  are on the canvas (verified with the fake provider echoing the components line).
- **SC-003**: Screens other than the system design screen and the diagram view download none of
  the canvas code (main bundle growth under 5%).
- **SC-004**: With the network off, the canvas renders text in its own hand-drawn font and the
  page makes zero requests to other hosts.
- **SC-005**: The text form of any scene stays under 4,100 characters, and the same scene always
  gives the same text.
- **SC-006**: Every graded system design report shows all seven rubric dimensions and one phase
  review row per phase.
- **SC-007**: The full test suite stays under 300 seconds.

## Assumptions

- Phases and their base timeboxes are fixed app structure (like the session state machine), not a
  content file; the interviewer's guidance about each phase lives in the prompt files.
- Moving to another phase does not trigger an interviewer turn by itself; the next answer's message
  says the phase changed.
- The diagram's text form is sent, never a picture (D-005); a picture for the model is a later
  option.
- The scene file uses the canvas tool's own open JSON format so it can be opened in other tools;
  the readable record of the design is the text form in `session.md`.
- Grading quotes still come only from the person's answers; diagram comments are not quotes.
