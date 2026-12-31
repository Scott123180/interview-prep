# Feature Specification: Coding screen wireframe (less vertical round, solo practice mode)

**Feature Branch**: `035-coding-screen-wireframe`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap row 035 (M10): "Design only: a wireframe update for a less vertical coding
screen and a solo problem-solving mode (no interviewer, like LeetCode) next to the interview
round, in `docs/wireframes/index.html` with notes. Nothing is built from it until you approve it
at the gate." Screens: `live-coding`, `setup`.

This is a **design-only** feature. Its deliverables are wireframe screens, their numbered notes,
a short design note and gate questions. It changes no app code. Feature 036 (M11) builds what
the user approves.

## Why: the user's words

- D-426: "this coding question page is really vertical. I think the ux needs to be thought of a
  lot before doing it."
- D-427: "there should be just a coding problem solving, not interactive interview session. so
  leetcode mode, and what was built right now. so just another mode."
- D-431: the redesign and the solo mode start as a wireframe that ends M10 for the user's review;
  M11 (036) builds it once approved.

## What is wrong today (measured)

The live coding round as built (021, 033, 034), measured headless with a run and one hint:

| Measure | 1280 × 800 | 1440 × 900 |
|---|---|---|
| Page height | 2222 px (2.8 screens) | 2222 px (2.5 screens) |
| Content width | 1104 px (capped; the rest is margin) | 1104 px (capped; 336 px unused) |
| Header (title, phase tag, time, then Pause/End on a second row) | 86 px | 86 px |
| Left column: problem, hints, phases stacked | 753 + 273 + 489 px | same |
| Right column: code panel (editor 354 px, about 16 lines), tests | 597 + 318 px | same |
| Interviewer pane starts at | 1682 px | 1682 px |
| Answer by and the mic | 2000-2200 px | 2000-2200 px |

To answer the interviewer the user scrolls about 1300 px away from the editor, and the editor is
the smallest of the main areas.

## Clarifications

### Session 2026-12-31

Autonomous mode: each answer is the recommended option, chosen from the wireframes, the roadmap,
the architecture and the constitution, and logged in `docs/decisions.md`. Every answer here is a
design choice the user confirms or changes at the M10 gate.

- Q: Which layout should the interview round use so it fits one laptop screen? → A: Two
  side-by-side panes under a one-row header. Left: the problem pane with tabs (Problem, Hints,
  Transcript) above a docked interviewer strip holding the latest turn, voice controls, the
  silence tag and the one answer input. Right: the editor with its toolbar above a bottom
  console (Tests, Output) that can be resized or collapsed to its summary line. Both splits are
  draggable and keyboard adjustable. Rejected: three columns (editor too narrow at 1280 px) and a
  full-width bottom conversation bar (takes editor height).
- Q: Where does the solo mode live in navigation and setup? → A: As a third Practice tab,
  "Solve problems", next to Coach's pick and All options, holding the problem list and filters.
  All options › Coding gains a mode choice (Mock interview, Solo practice) whose Solo option
  opens that tab with the same filters; the coding question page offers "Solve on your own"
  next to "Practice in a mock interview"; the coach's pick may recommend a solo problem. No new
  app navigation item.
- Q: How are solo attempts saved, and what do they count toward? → A: Each attempt is a session
  in the library (`sessions/<id>/`, kind solo coding) with the code, runs, hints, time and
  result. History lists it with a "Solo coding" type and a problem status; Trends adds a solo
  card (problems solved by pattern, first-submit pass rate, median time, hints per solve) apart
  from the rubric averages; plan items that ask for coding problems or a pattern drill count
  solved attempts. Mock-round readiness keeps using graded mocks only.
- Q: Does the solo mode show a reference solution? → A: "Show approach" (any time) or the
  first Submit opens the reference complexity and the whole hint ladder up to pseudocode. After
  the first Submit the result also offers "Show reference solution (Python)", opened only by
  choice and recorded in the attempt. This changes 034's rule (references kept out of the app),
  so it is a gate question; an on-request AI review explains and checks the user's own solution.
- Q: What does the screen do below the split layout's minimum size, down to 360 px? → A: Below
  1024 px wide or 640 px tall the panes become one column with a tab bar (Problem, Code, Tests,
  and Interviewer in the round). In the round the answer input stays pinned at the bottom in
  every tab; each tab scrolls inside itself.

## User Scenarios & Testing *(mandatory)*

The "tests" of a design feature are reviews: the user (at the gate) and a self-review against
this spec judge the wireframe. A headless check proves the wireframe file opens and navigates.

### User Story 1 - Judge a reworked interview round that fits one screen (Priority: P1)

The user opens the wireframe's *Live: coding* screen at a laptop size and sees the whole round
at once: a one-line header with phases and time, the problem, the editor, the test console and
the interviewer with the one answer input, with no page scrolling. The notes explain every part
and what stays the same as the round built in 021, 026, 029 and 033.

**Why this priority**: D-426 is the complaint; the round is already built and used.

**Independent Test**: open `docs/wireframes/index.html#live-coding` headless at 1280 × 800; the
frame shows header, problem, editor, console and interviewer dock; the notes list numbered
requirements covering every kept behavior.

**Acceptance Scenarios**:

1. **Given** the wireframe at 1280 × 800 with notes hidden, **When** *Live: coding* opens,
   **Then** the frame shows the header, the problem pane, the editor, the console and the
   interviewer dock without scrolling the page.
2. **Given** the notes panel, **When** the user reads *Live: coding*, **Then** each kept
   behavior (one answer input per mode, silence nudge, hint ladder, Run tests and Submit, Reset,
   seven languages with the not-set-up state, phases with time, interviewer voice and
   transcript, Pause and End, keyboard, screen reader, 360 px) has a numbered note.
3. **Given** the wireframe, **When** the user clicks a pane tab, a phase, Reveal hint or Run
   tests, **Then** the screen responds the way the existing wireframe screens do.

---

### User Story 2 - Judge a solo practice mode (Priority: P1)

The user opens the new solo practice screens: a problem list with filters and status, and a
solving workspace without an interviewer, phases or silence nudge. Run, Submit, hints on
request, an optional timer, a result with the reference complexity and an optional AI review
are shown, along with how an attempt is saved to History, Trends and the plan.

**Why this priority**: D-427 asks for it; it is the new mode.

**Independent Test**: open the solo screens in the wireframe; their notes describe the list,
filters, next-problem flow, workspace, result and saving.

**Acceptance Scenarios**:

1. **Given** the wireframe, **When** the user opens the solo list, **Then** it shows filters for
   pattern, difficulty and status, the solve language, a problem list with status, and a start
   or next-problem action.
2. **Given** the solo workspace, **When** the user clicks Submit, **Then** a result summary
   shows tests passed, time, hints used and the reference complexity, with Next problem and an
   on-request review.
3. **Given** the notes, **When** the user reads them, **Then** they say what the solo mode leaves
   out compared with the interview round and how attempts appear in History, Trends and the
   plan.

---

### User Story 3 - See where the solo mode lives (Priority: P2)

The user sees how to reach each mode from Practice, the question bank and the coach's picks, and
the flow map shows the new path.

**Why this priority**: a mode nobody finds is not "just another mode".

**Independent Test**: *Practice* in the wireframe shows the solo entry point; *Flow map* has a
lane for solo practice; the notes say how the two modes differ at setup.

**Acceptance Scenarios**:

1. **Given** *Practice*, **When** the user looks at its tabs and the Coding type, **Then** the
   solo mode is reachable in one click and the interview round stays where it is.
2. **Given** *Flow map*, **When** the user reads the lanes, **Then** one lane shows solo
   practice from entry to History.

---

### User Story 4 - Decide at the gate (Priority: P2)

The user reads a short design note with the measurements, at least two layouts with trade-offs,
the recommendation and 036's rough scope, and answers a few concrete open questions, each with a
recommendation.

**Independent Test**: `specs/035-coding-screen-wireframe/design.md` exists with those sections;
the gate questions appear in the notes and in the design note; captures of the screens at
1280 × 800 are in the feature folder.

**Acceptance Scenarios**:

1. **Given** the design note, **When** the user reads it, **Then** it states the problem with
   numbers, compares at least two layouts, recommends one and lists 036's scope.
2. **Given** the gate questions, **When** the user reads them, **Then** there are at most six,
   each with options and a recommendation.

### Edge Cases

- Narrow windows (below the split layout's minimum) and 360 px phones: panes become tabs; the
  answer input stays reachable without scrolling the whole page.
- Short windows (for example 1280 × 720 or browser zoom 125%): panes scroll inside, never the
  page.
- A language whose container image is not set up: the editor area says so and links to
  Settings › Code runner, as today.
- A long problem statement or many test results: the pane or console scrolls on its own.
- The solo list with filters that match nothing, or every problem in a filter solved.
- Leaving a solo problem mid-way: the draft is kept and the problem shows as attempted.
- A problem without a `coding:` block (the one concurrency problem): not offered in the solo
  mode.

## Requirements *(mandatory)*

### Functional Requirements

**Deliverables**

- **FR-001**: `docs/wireframes/index.html` MUST contain an updated `#live-coding` section and new
  solo practice section(s), using the file's existing primitives, `data-*` mechanics and markers.
- **FR-002**: Each changed or new section MUST have a `NOTES` entry with a `why` line and
  numbered requirements matching the blue markers on the screen; open questions for the gate
  MUST be in the entry's `q`.
- **FR-003**: `#setup` and `#flow` MUST show where the solo mode is reached; the app navigation
  in the wireframe MUST highlight Practice for the new screens.
- **FR-004**: `docs/wireframes/README.md` MUST list the new screens in its Screens table and
  describe what changed in a short dated section.
- **FR-005**: `specs/035-coding-screen-wireframe/design.md` MUST state the measured problem, at
  least two layout options with trade-offs, the recommendation and a rough scope for 036.
- **FR-006**: PNG captures of the changed and new screens at 1280 × 800 MUST be in the feature
  folder, taken headless.
- **FR-007**: The wireframe MUST still open and navigate: every listed screen shows, no script
  error occurs, and the existing interactions keep working.
- **FR-008**: No app code, test or content change; `npm run test:all` stays green.

**Interview round (what the design must cover)**

- **FR-010**: At 1280 × 800 and 1440 × 900 the round MUST fit the window with no page scroll;
  areas that overflow scroll inside themselves.
- **FR-011**: The editor MUST be the largest area and show at least 20 lines at 1280 × 800 with
  the console at its default size.
- **FR-012**: The header MUST be one row holding type and persona, phases with the current
  phase's time, the round's time, Pause and End.
- **FR-013**: The interviewer's latest turn, voice controls, transcript, the silence tag and the
  one answer input for the chosen mode (push to talk, hands free or typing; 026) MUST stay on
  screen next to the editor.
- **FR-014**: The hint ladder, Run tests, Submit (hidden tests as counts), Reset to starter and
  the language picker (seven languages, not-set-up state with a Settings link) MUST be kept.
- **FR-015**: The split MUST be adjustable by mouse and keyboard. Below 1024 px wide or 640 px
  tall the panes MUST become one column with a tab bar (Problem, Code, Tests, Interviewer), the
  round's answer input pinned at the bottom, down to 360 px.
- **FR-017**: The layout MUST be two panes under the header: problem tabs (Problem, Hints,
  Transcript) above a docked interviewer strip on the left; the editor above a resizable,
  collapsible console (Tests, Output) on the right.
- **FR-016**: Every pane MUST be a labelled region reachable by keyboard; results and interviewer
  turns MUST be announced to screen readers as today.

**Solo mode (what the design must cover)**

- **FR-020**: The solo mode MUST have no interviewer, no phases, no silence nudge, no voice
  answer and no hiring-signal grade.
- **FR-021**: It MUST offer a problem list with filters (pattern, difficulty, status), a search,
  the solve language, each problem's status (new, attempted, solved) and a next-problem action.
- **FR-022**: Its workspace MUST reuse the round's problem pane, editor and console, with hints
  on request, Run tests, Submit, an optional timer and a way to the next problem.
- **FR-023**: After Submit it MUST show a result summary: tests passed, time, hints used, the
  reference complexity, and an optional on-request AI review of the solution.
- **FR-024**: It MUST say how an attempt is saved (a session in the library, kind solo coding),
  how it appears in History (a "Solo coding" type) and Trends (a separate solo card), and that it
  counts toward plan items asking for coding problems or a pattern drill, not toward mock-round
  readiness.
- **FR-025**: The solo mode MUST be reached from a third Practice tab ("Solve problems"), from a
  mode choice under All options › Coding, from the coding question page ("Solve on your own")
  and from the coach's picks; no new app navigation item.
- **FR-026**: "Show approach" or the first Submit MUST show the reference complexity and the
  whole hint ladder; after the first Submit the result MUST offer "Show reference solution
  (Python)" (pending the gate answer); opening either MUST be recorded in the attempt.

### Key Entities

- **Solo attempt**: one problem worked in the solo mode: problem, language, code, runs, hints
  with times, time spent, result, optional review. Saved as a session in the library like other
  sessions.
- **Problem status**: per problem, derived from its attempts: new, attempted or solved.

## Success Criteria *(mandatory)*

- **SC-001**: In the wireframe at 1280 × 800 the reworked round shows problem, editor, console and
  the answer input at once with no page scroll (the frame's height fits the window).
- **SC-002**: Every behavior listed in FR-013 and FR-014 is covered by a numbered note.
- **SC-003**: The design note compares at least two layouts and the gate has at most six
  questions, each with a recommendation.
- **SC-004**: A headless check opens every wireframe screen with no script error, and the two
  changed or new screens are captured at 1280 × 800.
- **SC-005**: `npm run test:all` passes with zero skipped tests.

## Assumptions

- The wireframe stays low fidelity: grey boxes and blue markers, no product branding. Patterns
  from familiar solo practice sites are described in our own words.
- The wireframe frame is a laptop window in focus mode (no app navigation), as the other live
  screens are.
- Building the layout (pane splitter, tabs, console, solo list, solo session kind) is 036's job,
  after the gate.
- Showing the Python reference solution changes 034's rule (D-533); the wireframe shows it
  after the first Submit, pending the user's answer at the gate.
