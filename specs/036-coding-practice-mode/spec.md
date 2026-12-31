# Feature Specification: Coding practice mode (one-window round and solo problem solving)

**Feature Branch**: `036-coding-practice-mode`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap row 036 (M11): "Build the approved wireframe: the reworked coding screen and
the solo problem-solving mode next to the interview round". Screens: `live-coding`, `setup`,
`question` (and the new `coding-practice`). The wireframe was approved at the M10 gate with the
six answers of D-558; the design note is `specs/035-coding-screen-wireframe/design.md`.

## Why: the user's words

- D-426: "this coding question page is really vertical. I think the ux needs to be thought of a
  lot before doing it."
- D-427: "there should be just a coding problem solving, not interactive interview session. so
  leetcode mode, and what was built right now. so just another mode."
- M10 review (D-557): "the elements at the top bar are bunched up and the text exits their
  bubbles". No text may spill out of a pill or button at any width.
- D-558: all six gate questions answered as recommended (layout A; a third Practice tab; the
  Python reference after the first Submit, recorded; plan credit but not readiness; timer off by
  default; system design unchanged in M11).

## Clarifications

### Session 2026-12-31

Autonomous mode: each answer is the recommended option, chosen from the wireframes, the roadmap,
the architecture and the constitution, and logged in `docs/decisions.md`.

- Q: When is a solo attempt finished, and what does History show for one that is not solved? → A:
  An attempt stays open (resumable, file status `active`) until a Submit passes every test, then
  it is `completed` (solved) and further runs on screen still save to it. History shows its result
  ("Solved", "Solved with help" or "Not solved") instead of an interview status, never
  "interrupted", and it can always be deleted.
- Q: What does the attempt file hold of the interview fields (persona, pushback, feedback timing,
  length, AI)? → A: None of them: a solo attempt is the session file with `type: solo-coding`, the
  level, the question as source, and a `solo:` block; the interview fields are required only for
  interview sessions. Its body is a short readable heading, its code is in the usual
  `solution.<ext>` files.
- Q: Are solo hints the prepared ladder only, or tailored by the coach like the round's later
  rungs? → A: Prepared only: no AI call for a hint, and Show approach opens the whole ladder at
  once.
- Q: How is the attempt's time measured? → A: The time the solving screen is open and visible on
  this attempt, counted by the page and sent with each save, run, hint and Submit; the server keeps
  the largest value. The solve time is the time at the first passing Submit.
- Q: How does the coach's pick offer solo practice? → A: A pick for a coding drill item gets a
  second action, "Solve on your own", opening Solve problems with that pattern; no new pick kind
  or scoring change.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The interview round fits one window (Priority: P1)

A candidate in a coding mock interview reads the problem, writes code, runs tests and answers the
interviewer without scrolling the page. The interviewer sits under the problem, the editor takes
the right side, and test results sit in a console under the editor.

**Why this priority**: It answers D-426 directly and changes a screen people already use; the
solo mode reuses the same workspace.

**Independent Test**: Start a coding round at 1280 × 800, run the tests and send an answer: the
page never scrolls, the answer input is visible beside the editor, and the results appear in the
console.

**Acceptance Scenarios**:

1. **Given** a coding round at 1280 × 800, **When** it opens, **Then** the page height equals the
   window, the header is one row, the editor shows at least 20 lines with the console open, and
   the interviewer's latest turn and the answer input are visible under the problem.
2. **Given** the round, **When** the candidate presses Run tests (or Ctrl+Enter in the editor),
   **Then** the console opens if folded, its summary line says how many examples passed, and each
   example shows input, expected and got.
3. **Given** the problem pane, **When** the candidate picks the Hints tab and reveals a hint,
   **Then** the hint appears with its time, the tab badge counts it, and the independence rule of
   021 still applies.
4. **Given** the splitters, **When** the candidate drags one or focuses it and presses the arrow
   keys, Home or End, **Then** the panes resize within their limits (problem 25-60% of the width,
   console 15-70% of the right side) in 5% steps, double-click resets, and the next round opens
   with the same sizes.
5. **Given** a window under 1280 px wide, **When** the header is shown, **Then** no phase pill or
   button shrinks or lets its text spill out; upcoming phases drop their times and the provider and
   effort move to the round name's tooltip; under 1080 px the stepper becomes a phase menu.
6. **Given** a window below 1024 px wide or 640 px tall (down to 360 px), **When** the round is
   shown, **Then** one column with a tab bar (Problem, Code, Tests, Interviewer) replaces the
   panes, and the answer input stays pinned at the bottom on every tab.
7. **Given** focus in the editor with push to talk chosen, **When** the candidate presses
   Ctrl+Shift+M, **Then** recording starts, and pressing it again stops it; F6 and Shift+F6 move
   focus between the problem, editor, console and interviewer; `?` lists the shortcuts.

---

### User Story 2 - Solve a problem on your own (Priority: P1)

A candidate opens Practice › Solve problems, picks a problem (or Start next problem), writes code
in their chosen language, runs the examples, submits, and sees a result: solved or not, examples
and hidden tests passed, language, time and hints. No interviewer, phases, silence nudge, voice or
grade.

**Why this priority**: This is the "leetcode mode" the user asked for (D-427).

**Independent Test**: From Practice › Solve problems open a problem, write a passing solution,
Submit: the Result tab says Solved with the counts, and History lists the attempt as Solo coding.

**Acceptance Scenarios**:

1. **Given** Practice, **When** the candidate opens it, **Then** three tabs show (Coach's pick,
   All options, Solve problems), and Coach's pick (or All options without a plan) still opens
   first.
2. **Given** the Solve problems tab, **When** it opens, **Then** it lists the runnable coding
   problems with status (new, attempted, solved), title, pattern, difficulty, last attempt (date
   and language) and best time, with filters for pattern (with counts, several at once),
   difficulty, status, "Only my level" (on by default when the plan has a target level) and
   search, and a Progress by pattern panel (solved out of total).
3. **Given** filters that match nothing, **When** the list renders, **Then** it says "No problems
   match these filters" with Clear filters; when every match is solved it says "All solved here.
   Try Hard, or another pattern."
4. **Given** the tab, **When** the candidate presses Start next problem, **Then** the next new or
   attempted problem in the filter opens, from the weakest pattern first, easier first within it,
   in the "Solve in" language with the chosen Timer default.
5. **Given** the solving screen, **When** it opens, **Then** the header has back to Problems,
   the title, difficulty, pattern, status, the timer choice (Off, Stopwatch, countdown of 15, 25
   or 40 minutes by difficulty; Off by default), Show approach, keyboard help and Next problem;
   no Pause or End.
6. **Given** the solving screen, **When** the candidate presses Run tests, **Then** the examples
   run in a container and the console shows the results as in the round; Submit (the primary
   action, Ctrl+Shift+Enter) runs the hidden tests too and opens a Result tab that grows the
   console.
7. **Given** a Submit, **When** the Result tab shows, **Then** it says Solved or Not yet, examples
   and hidden tests passed, language, time, hints used and whether this was the first Submit, the
   reference complexity, All hints, Review my solution, Show reference solution (Python), Next
   problem and Solve again in another language.
8. **Given** a problem opened and left untouched, **When** the candidate leaves, **Then** nothing
   is saved; after the first edit or run the attempt is saved in the library, and leaving keeps
   its draft, which the problem resumes next time.

---

### User Story 3 - Learn from an attempt: hints, approach, review, reference (Priority: P2)

While solving, the candidate can take hints one at a time or open the whole approach; after a
Submit they can ask the AI to review their own code, and see the Python reference solution.

**Why this priority**: Solo practice is for learning; these turn a failed attempt into progress.

**Independent Test**: Take one hint, Submit, press Review my solution (fake provider) and Show
reference solution: the review shows comments by line, the reference shows, and the attempt in
History records the hint, the review and that the reference was seen.

**Acceptance Scenarios**:

1. **Given** the Hints tab, **When** the candidate shows a hint, **Then** the next prepared hint
   appears with its time; hints carry no score, and the attempt records them.
2. **Given** Show approach, **When** pressed, **Then** the whole hint ladder up to pseudocode and
   the reference complexity open, and the attempt records that the approach was shown.
3. **Given** a first Submit, **When** the Result shows, **Then** All hints and the reference
   complexity are open to read without counting as hints used.
4. **Given** the Result, **When** the candidate presses Review my solution, **Then** the screen
   says what is sent and to which provider, one grader-job call explains and checks the code with
   comments by line and a complexity check, and the review is saved with the attempt.
5. **Given** no Submit yet, **When** the Result is not open, **Then** the reference solution
   cannot be shown; after the first Submit, Show reference solution (Python) shows it, records the
   time, and an attempt solved after seeing it is marked "solved with help".
6. **Given** the live interview round, **When** anything is shown, **Then** the reference solution
   is never offered there.

---

### User Story 4 - Solo attempts in History, Trends and the plan (Priority: P2)

Each attempt is a file in the library. History lists it as "Solo coding" and opens it read-only.
Trends shows a solo card. Plan items that ask for coding problems count solved attempts; mock-round
readiness does not.

**Why this priority**: Files are the source of truth, and practice has to show up in progress.

**Independent Test**: Solve one problem; History shows a Solo coding row that opens read-only with
the code, result, hints and review; Trends shows the solo card; a plan drill item for coding is
done by it; readiness is unchanged.

**Acceptance Scenarios**:

1. **Given** a saved attempt, **When** History opens, **Then** it lists the attempt with type
   "Solo coding", the problem title and its result, can filter by that type, and the row opens a
   read-only view (code, runs, result, hints, approach, review, reference seen).
2. **Given** solved attempts, **When** Trends opens, **Then** a solo card shows problems solved by
   pattern, the first-Submit pass rate, the median time to solve and hints per solve, apart from the
   rubric averages.
3. **Given** a plan drill item for coding (or for that problem) in the week of a solved attempt,
   **When** the plan is read, **Then** the item is done by that attempt; readiness and the coding
   round's readiness label are unchanged by solo attempts.
4. **Given** a coding question's detail page, **When** it shows, **Then** it offers "Solve on your
   own" next to "Practice in a mock interview", and its attempts include solo ones.
5. **Given** All options with Coding chosen, **When** the candidate picks Mode › Solo practice,
   **Then** the Solve problems tab opens with the chosen subcategory as its pattern filter.

---

### Edge Cases

- A language that is not set up is marked "(not set up)" and its notice links to Settings › Code
  runner; Run and Submit say what is missing (033). There is no host fallback.
- A problem file removed from the library: the list leaves it out; an attempt at it still opens
  read-only in History with its title from the file.
- A problem without a Python reference file (a user's own problem): Show reference solution says
  there is none.
- The review fails (provider missing or a timeout): the message shows with Try again, nothing is
  saved, the attempt is unchanged.
- A second Run while one runs is refused, as in the round.
- Countdown reaching zero says "Time's up" and keeps counting the time; it never stops the attempt.
- Window resized across a breakpoint: the panes and tab bar switch without losing the code or the
  answer draft.
- Stored pane sizes outside the limits (edited by hand or from an older version) are clamped.
- The library folder is not set: Solve problems says so like other screens, and nothing is saved.
- An attempt file edited by hand into an invalid shape shows in History's issues, like any bad
  session file.

## Requirements *(mandatory)*

### Functional Requirements

**Shared coding workspace**

- **FR-001**: Both coding screens MUST fit one window: the page does not scroll; the problem pane,
  editor and console scroll inside themselves. Focus mode: no app navigation, the whole window
  width.
- **FR-002**: The workspace MUST have two panes split by a vertical splitter (problem 25-60% of the
  width, 38% to start) and, on the right, a horizontal splitter between the editor and the console
  (console 15-70%, 30% to start). Splitters MUST be operable by mouse and keyboard (separator role,
  arrow keys in 5% steps, Home and End for the limits, double-click resets) and the sizes MUST be
  kept for the next coding screen (per screen kind).
- **FR-003**: The editor MUST fill its pane (at least 20 lines at 1280 × 800 with the console at
  30%).
- **FR-004**: The console MUST have Tests and Output tabs and a summary line that always shows
  ("Not run yet", "Run: 4 of 5 passing", "Running tests…"); it opens by itself on a run, and Hide
  folds it to the summary line.
- **FR-005**: The editor toolbar MUST offer the problem's languages (one not set up marked, with
  the Settings › Code runner notice), Reset to starter (asks first), Run tests and Submit; the
  round's primary action is Run tests, the solo screen's is Submit.
- **FR-006**: Shortcuts: Ctrl+Enter runs and Ctrl+Shift+Enter submits from anywhere on the screen,
  including the editor; F6 and Shift+F6 move focus between the panes' regions; `?` opens a list of
  the shortcuts; Escape then Tab still leaves the editor.
- **FR-007**: Below 1024 px wide or 640 px tall the workspace MUST become one column with a tab
  bar (Problem, Code, Tests, plus Interviewer in the round); each tab scrolls inside itself; the
  tabs follow the tab pattern; it MUST work at 360 px.
- **FR-008**: Every pane is a labelled region; tabs follow the tab pattern (arrow keys); results
  are announced as today.
- **FR-009**: No text may spill out of a pill, tab or button at any window width from 360 px up;
  pills never shrink below their text.

**The interview round (layout A)**

- **FR-010**: The round header MUST be one row: type and persona (the AI provider and effort
  beside it from 1280 px, else in the name's tooltip), the phase stepper (done phases ticked, the
  current one with its time, upcoming ones with their times from 1280 px, click a phase to make it
  current), time left, keyboard help, Pause or Resume, End interview. Under 1080 px the stepper is a
  phase menu; under 900 px the header may take two rows.
- **FR-011**: The problem pane MUST have Problem, Hints (badge with hints used) and Transcript
  tabs; the hint ladder, independence rule and tailored rungs of 021 stay unchanged.
- **FR-012**: The interviewer MUST dock under the problem pane: the latest turn (or the one
  streaming), voice on or off, Stop speaking, Hide text, open Transcript, the silence tag and nudge
  of 021, Answer by and exactly one input for the chosen mode (026), turn problems with Try again.
- **FR-013**: Ctrl+Shift+M MUST start and stop push to talk while focus is in the editor; Space
  works outside it as today.
- **FR-014**: The round keeps its behaviour otherwise: phases, nudges, runs, Submit, the final
  evaluation at the end, grading, and the reference solution is never shown.

**The solo mode**

- **FR-020**: Practice MUST gain a third tab, Solve problems; Coach's pick stays the first tab
  shown when a plan exists; the address `?tab=solve` (with optional `pattern=`) opens it.
- **FR-021**: The Solve problems tab MUST list every library coding problem that has a runnable
  block, with status, title (opens the solving screen), pattern, difficulty, last attempt (date and
  language) and best (time and hints of the fastest solve).
- **FR-022**: Filters: pattern (coding subcategories with runnable problems, with counts, several
  at once), difficulty (several), status (several; all on by default), "Only my level" (on by
  default when the plan has a target level, naming it; offered only then) and search over the
  title. Filters stay while the app is open. Empty and all-solved states have their own messages
  with Clear filters.
- **FR-023**: Status per problem MUST be: solved once any Submit passed every example and hidden
  test; attempted once an attempt exists (code edited or run); else new.
- **FR-024**: Start next problem MUST open the next new or attempted problem in the filter: from
  the pattern with the lowest solved share among those with unsolved problems, then easy before
  medium before hard, then attempted before new, then by title. Next problem on the solving screen
  uses the same order, skipping the current problem.
- **FR-025**: "Solve in" MUST set the starting language (all seven offered, ones not set up
  marked) and "Timer" the timer default; both are remembered on this computer.
- **FR-026**: The solving screen MUST use the workspace without the interviewer, phases, silence
  nudge, voice, Pause, End and grade. Header per US2-5; under 1280 px the topic tags and the
  "Timer" label hide and the title shortens with an ellipsis (full title in its tooltip).
- **FR-027**: Problem pane tabs: Problem (statement, signature in the chosen language, examples,
  constraints, why interviewers ask it), Hints, Attempts (earlier attempts at this problem: date,
  language, result, time, hints; each opens read-only in History).
- **FR-028**: Hints MUST be the problem's prepared ladder, one at a time, each recorded with its
  time; no score. Show approach MUST open the whole ladder and the reference complexity and record
  the time it was shown.
- **FR-029**: The timer is display only: Off (time still recorded), Stopwatch, or a countdown of
  15, 25 or 40 minutes for easy, medium or hard; at zero it says "Time's up" and keeps going. The
  recorded time is the time the solving screen was open on this attempt.
- **FR-030**: After a Submit the console MUST open a Result tab and grow (editor keeps about 12
  lines) with the content of US2-7. "First Submit" means the first Submit of this attempt passed.
- **FR-031**: Review my solution MUST make one grader-job call on request only, after saying what
  it sends (problem, code, latest results) and to which provider; it returns a summary, a
  correctness verdict, a complexity check against the reference and comments by line; it is saved
  with the attempt and shown again when the attempt opens. A failure shows the message and Try
  again and saves nothing.
- **FR-032**: Show reference solution (Python) MUST be offered only after the attempt's first
  Submit, show the problem's Python reference, and record the time; an attempt whose first passing
  Submit came after seeing it is "solved with help". The round never offers it.
- **FR-033**: Solve again in another language MUST start a new attempt of the same problem with
  the chosen language.
- **FR-034**: An attempt MUST be saved as a session folder in the library (`sessions/<id>/`, kind
  solo coding) with the code per language, the runs, hints, approach, time, timer choice, result,
  review and reference seen; it is written at the first edit or run, never on open. Opening a
  problem resumes its newest unsolved attempt; a problem whose newest attempt is solved starts a
  fresh one.
- **FR-035**: Code MUST run only in containers through the existing runner; no host fallback.

**Other ways in, and the record**

- **FR-040**: All options MUST offer, when Coding is the interview type, Mode: Mock interview (the
  form as today) or Solo practice, which opens Solve problems with the chosen subcategory as its
  pattern filter.
- **FR-041**: A coding question's page (one with a runnable block) MUST offer "Solve on your own"
  beside "Practice in a mock interview"; its attempts list includes solo attempts.
- **FR-042**: History MUST list solo attempts as type "Solo coding" with the problem title and
  result, filter by that type, allow delete, and open a read-only attempt view.
- **FR-043**: Trends MUST show a solo card: solved by pattern, first-Submit pass rate, median time
  to solve, hints per solve, over the same 30-day window as the other cards.
- **FR-044**: Plan drill items for the coding category, a coding subcategory, or that problem MUST
  count a solved attempt in their week; solo attempts MUST NOT change readiness or the coach's
  weak-dimension picks.
- **FR-045**: When the coach's pick card is for a coding drill item, it MUST offer a second action,
  "Solve on your own", opening Solve problems with that pattern; picks are not rescored.
- **FR-046**: History MUST show a solo attempt's result ("Solved", "Solved with help", "Not
  solved") in place of an interview status; an unsolved attempt is never shown as interrupted.

### Key Entities

- **Solo attempt**: one session folder: the problem, level, language, timer choice, time, code per
  language, runs (count, last run, first passing Submit), hints with times, approach time,
  reference seen time, review, status (solved or not).
- **Problem status**: derived per problem from its attempts: new, attempted, solved; last attempt;
  best solve.
- **Workspace sizes**: the problem-pane width and console height per screen kind, kept on this
  computer.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 1280 × 800 and 1440 × 900 both coding screens are exactly one window tall (no
  page scroll), and the round's answer input is visible beside the editor.
- **SC-002**: The editor shows at least 20 lines at 1280 × 800 with the console at its start size.
- **SC-003**: At every width from 360 to 1600 px no header pill or button's text overflows its box
  (checked headlessly at several widths).
- **SC-004**: A candidate goes from Practice to a solved Submit of a problem in at most four
  actions besides typing code (open tab, open problem, Submit).
- **SC-005**: Every solo attempt with an edit or run is in History after a reload; an untouched
  open saves nothing.
- **SC-006**: Both coding screens pass the axe check and work at 360 px.
- **SC-007**: The full suite stays green, with zero skips, in under 300 s.

## Assumptions

- The 033 runner, the 034 problems and their Python references in the repo are reused as they
  are. A user's own problem without a reference file has no reference to show.
- Solo hints are the prepared ladder only (no tailored AI hint), so Show approach can open them
  all at once without an AI call.
- The grader job (Claude by default, `config/ai.yaml`) does the review; tests use the fake provider.
- "My level" is the plan's target level (IC first, else EM); without a plan the level filter is not
  offered.
- Pane sizes, "Solve in" and "Timer" are UI preferences kept in the browser, not library data.
- The system design screen is not changed (D-558 answer 6).
