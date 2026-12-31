# Feature Specification: System design round in one window

**Feature Branch**: `037-system-design-workspace`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap row 037 (M12): "Put the system design round on 036's one-window workspace (your
M10 gate answer 6, D-558): a header that measures itself (headerFit), the interviewer docked under
the problem with the compact voice row, diagram and notes filling the right side, no page scroll,
the narrow tab bar with the answer box pinned. Update the `live-system-design` wireframe and its
notes first, in the same feature." Screen: `live-system-design` (wireframe v0.5, updated by this
feature, modelled on `live-coding`).

## Why: the user's words

- D-558 answer 6 (M10 gate): the system design round should get the coding round's one-window
  treatment "later, not in M11".
- D-575 (M11 gate): text must stay inside its pill and in view at every width, whatever the role
  name or AI line; the whole answer box must be in view at 1280 × 800.

## Clarifications

### Session 2026-12-31

Autonomous mode: each answer is the recommended option, chosen from the wireframes, the roadmap,
the architecture and the constitution, and logged in `docs/decisions.md` (D-578 to D-582).

- Q: Diagram and notes side by side or stacked on the right? → A: Stacked: the canvas on top,
  filling the width, the notes under it behind a horizontal splitter (15-70%, 30% to start), the
  coding round's editor-and-console arrangement. Side by side would leave the canvas about 500 px
  wide at 1280.
- Q: Where does "What the interviewer sees" (the diagram as text, 020) go? → A: A second tab of the
  notes pane, beside Notes; the pane's head line shows the save state for both.
- Q: Does 020's "Next phase" button stay? → A: No. As in the coding round, the stepper (or phase
  menu) and the interviewer's Move on change phases; the "Click a phase to make it current" hint
  goes with the old phase card.
- Q: What does the Problem tab show, given design questions have only a title? → A: The title, the
  interviewer's opening turn (the brief as asked), and the suggested time of every phase, so the
  timeboxes stay readable when the header drops upcoming times.
- Q: Space while the canvas has focus? → A: Left to the canvas (Space pans in the drawing tool);
  push to talk from the canvas is Ctrl+Shift+M, as from the code editor.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The system design round fits one window (Priority: P1)

A candidate in a system design mock sees the phases, the question, the interviewer, the diagram and
the notes at once, and answers without scrolling the page. The interviewer sits under the problem,
the diagram fills the right side, and the notes sit under the diagram.

**Why this priority**: it is the roadmap row; the current round is a long page where the canvas,
the notes and the answer box compete for one column.

**Independent Test**: start a system design round at 1280 × 800 and check the page never scrolls,
the canvas fills the right side, and the whole answer box is in view.

**Acceptance Scenarios**:

1. **Given** a system design round at 1280 × 800, **When** it opens, **Then** the page does not
   scroll; the header, the problem pane with the interviewer dock, the diagram and the notes are
   all in view, and the whole answer box is in view.
2. **Given** the round, **When** I draw on the canvas and type notes, **Then** both are saved
   together as before (020) and the notes pane's head shows Saving…, then Saved (or the error).
3. **Given** the round, **When** I open "What the interviewer sees", **Then** I see the diagram as
   the interviewer reads it.
4. **Given** the round, **When** I drag or key the splitters, **Then** the problem pane takes
   25-60% of the width and the notes 15-70% of the right side, and the sizes are kept for the next
   design round (separately from the coding round's).
5. **Given** the round ended, **When** I look at it, **Then** the canvas is read-only, the notes are
   read-only and the dock shows the ending card (See your feedback, or the next loop round).

---

### User Story 2 - The header fits at every width (Priority: P1)

The header shows the round name, the AI line, the seven phase pills with times, time left, keyboard
help, Pause and End interview. Whatever the role name or AI line, nothing is cut off: it measures
itself and steps down (upcoming times and the AI line go, then a phase menu, then two rows).

**Why this priority**: the M11 gate found a cut-off header at 1280 × 800 (D-575); seven design
phases are longer than the coding round's six.

**Independent Test**: open the round at widths from 1440 to 360 px and check no pill, tag or
button spills its text and nothing runs past the header's edge.

**Acceptance Scenarios**:

1. **Given** a wide window, **When** the round opens, **Then** all seven phase pills show, the
   current one with its time, done ones ticked, upcoming ones with their timebox.
2. **Given** any width from 1440 to 360 px, **When** the header lays out, **Then** no text spills
   out of its pill or button and the header's content stays inside its edge.
3. **Given** the stepper or the phase menu, **When** I pick a phase, **Then** it becomes current
   (020's behaviour: the interviewer follows, the timeline records it).

---

### User Story 3 - Talk and listen without leaving the canvas (Priority: P2)

The interviewer dock shows the latest turn (or the one streaming), the compact voice row (Voice,
Replay or Stop, Hide text), Transcript, the interviewer's "move on" suggestion with Move on, and the
one answer input for the chosen mode.

**Independent Test**: send a typed answer, see the reply in the dock, follow Move on, open the
transcript.

**Acceptance Scenarios**:

1. **Given** the round, **When** I send an answer, **Then** the board is saved first (020) and the
   reply streams into the dock.
2. **Given** the interviewer suggests the next phase, **When** I press Move on, **Then** that phase
   becomes current.
3. **Given** the dock, **When** I press Transcript, **Then** the problem pane shows the Transcript
   tab with the whole conversation.
4. **Given** push to talk, **When** focus is on the canvas, **Then** Space is left to the canvas
   (it pans) and Ctrl+Shift+M still starts and stops the recording.

---

### User Story 4 - Narrow windows and phones (Priority: P2)

Below 1024 px wide or 640 px tall, the round is one column with a tab bar (Problem, Diagram, Notes,
Interviewer); the phases become a menu; the answer input stays pinned at the bottom on every tab.

**Independent Test**: open the round at 360 × 740 and switch tabs; the answer input stays shown.

**Acceptance Scenarios**:

1. **Given** a 360 px window, **When** I pick Diagram, Notes, Problem or Interviewer, **Then** that
   area fills the column and the answer input stays at the bottom.
2. **Given** the narrow layout, **When** I pick Diagram, **Then** the canvas is shown at the
   column's size (not blank, not "Loading…" for ever).

### Edge Cases

- The canvas fails to load: the diagram pane shows the plain failure message (020), the rest of the
  round works.
- A board save fails: the notes head shows the error as an alert, the next save or answer retries
  (020).
- Ending the interview saves a pending drawing first (020).
- A loop round shows its loop tag in the header and the next-round panel when it ends (023).
- Notes kept while switching between the Notes and "What the interviewer sees" tabs, and between
  narrow tabs: nothing typed is lost.
- Hide text and the voice controls behave as in the coding round (017, compact).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system design round MUST use the coding round's one-window workspace: no page
  scroll at any window size from 360 × 640 up; each pane scrolls inside.
- **FR-002**: The header MUST be the coding round's header: round name (type · persona), the AI
  line, loop tag, the phase stepper (done ticked, current with its time, upcoming with its
  timebox), time left, keyboard help, Pause and End interview; it MUST measure itself and take the
  first layout that fits (full, shorter, phase menu, wrapping) so nothing is cut off.
- **FR-003**: Clicking a phase pill or picking it in the phase menu MUST make it current (020).
- **FR-004**: The left pane MUST have Problem and Transcript tabs. Problem shows the question title,
  the interviewer's opening turn, and the suggested time of every phase.
- **FR-005**: The interviewer dock MUST sit under the problem with the latest (or streaming) turn,
  the compact voice controls, Transcript (opens the Transcript tab), the "move on" suggestion with
  Move on, and the answer input (or the ending card once the round ended).
- **FR-006**: The right side MUST hold the drawing canvas filling its pane, and under it a notes
  pane with Notes and "What the interviewer sees" tabs, a head line with the save state that always
  shows, and Hide/Show.
- **FR-007**: Saving MUST work as in 020: drawing and notes saved together after a short pause,
  before each answer and before ending; a failed save is shown as an alert and retried.
- **FR-008**: Both splitters MUST resize by pointer and keyboard (5% steps, Home/End, double-click
  resets); problem 25-60% (38% start), notes 15-70% (30% start); sizes kept in this browser for the
  next design round, separately from coding rounds.
- **FR-009**: Each pane MUST be a labelled region; F6 / Shift+F6 MUST move between problem,
  interviewer, diagram and notes; ? MUST list the shortcuts.
- **FR-010**: Below 1024 px wide or 640 px tall the round MUST be one column with a tab bar
  (Problem, Diagram, Notes, Interviewer), the answer input pinned at the bottom on every tab.
- **FR-011**: Space MUST NOT start push to talk while focus is on the canvas; Ctrl+Shift+M MUST.
- **FR-012**: After the round ends the canvas and notes MUST be read-only; the report, History and
  grading of design rounds MUST be unchanged.
- **FR-013**: The wireframe section `live-system-design` and its notes MUST describe this layout
  (done first in this feature).

### Key Entities

- **Workspace sizes (design)**: the problem and notes split for design rounds, kept in the
  browser's local storage like the coding round's (D-564); not library data.

## Success Criteria *(mandatory)*

- **SC-001**: At 1280 × 800 and 1440 × 900 the round's page height equals the window height (no
  page scroll), and the whole answer box is in view.
- **SC-002**: At nine widths from 1440 to 360 px, no header pill, tag, button or pane tab spills its
  text, and nothing runs past the header's edge.
- **SC-003**: At 1280 × 800 the canvas is at least 700 × 450 px with the notes at their start size.
- **SC-004**: The 020 journey (draw, notes, answer, Move on, end, design report, diagram in
  History) still passes end to end.

## Assumptions

- The workspace components of 036 are generalized, not copied: the right side takes named main and
  lower areas (code and tests for coding, diagram and notes for design).
- 020's "Next phase" button and "Click a phase to make it current" hint go with the old phase card,
  as in the coding round: the stepper, the menu and Move on change phases.
- No server, file format or prompt change: this is a screen change.
