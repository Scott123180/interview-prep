# Design note: coding screens (035)

Design-only feature for the M10 gate. Feature 036 (M11) builds what you approve. The wireframe
is `docs/wireframes/index.html` (`#live-coding`, `#coding-practice`, the *Solve problems* tab of
`#setup`, the *Solo coding* lane of `#flow`). Tick **Full window** in its top bar to see a
screen at your browser's size.

Your input: D-426 "this coding question page is really vertical. I think the ux needs to be
thought of a lot before doing it." D-427 "there should be just a coding problem solving, not
interactive interview session. so leetcode mode, and what was built right now. so just another
mode."

## 1. What is wrong with the current layout

Measured headless on the built round (021, 033, 034) after a run and one hint:

| Measure | 1280 × 800 | 1440 × 900 |
|---|---|---|
| Page height | 2222 px, 2.8 screens | 2222 px, 2.5 screens |
| Content width | 1104 px (capped) | 1104 px; 336 px of the window unused |
| Header | 86 px: title, phase tag and time, then Pause and End on a second row | same |
| Left column | problem 753 px, hints 273 px, phases 489 px, stacked | same |
| Right column | code panel 597 px (editor 354 px, about 16 lines), tests 318 px | same |
| Interviewer pane | starts at 1682 px (302 px tall) | same |
| Answer by and the mic | 2000-2200 px | same |

What that means while solving:

- **Talking means leaving the code.** The mic is about 1300 px below the editor. A coding round
  is "code while explaining", so the two most used things are two screens apart.
- **The editor is the smallest main area.** 16 lines of a 2222 px page; a wider window does not
  help, because the page stops at 1104 px.
- **Rarely used parts take prime space.** The phase list (489 px) is mostly a timer; the hints
  card is tall before any hint is used.
- **Results push the page longer.** Each failing test adds a block under the editor.

## 2. Patterns from solo practice and pairing tools

Described in our own words, for patterns only (no product's look or branding):

- Practice sites put the **statement on the left and the editor on the right**, with a
  **console under the editor** that shows test results and printed output and can be folded.
- The statement side has **tabs**: description, hints or editorial, and your past submissions.
- A **problem list** carries status markers (solved, tried), difficulty, topic tags, a search,
  and a "pick one for me" button; progress per topic is shown as counts.
- Solutions or write-ups usually unlock after you have tried; a timer is optional.
- Pairing and interview tools keep the **conversation in a narrow strip** beside the code
  rather than in a separate page area, so the candidate never loses the code while talking.
- Everything is **one window**: panes scroll, the page does not.

## 3. Layouts considered (interview round)

All options keep the one-row header (type and persona, phase stepper with the current phase's
time, time left, Pause, End) and use the whole window width in focus mode.

### A. Two panes, interviewer docked under the problem (recommended, drawn)

Left (38%, 25-60%): Problem / Hints / Transcript tabs, then a docked interviewer strip (latest
turn, voice controls, silence tag, Answer by, the one input). Right: editor toolbar, editor, and
a console (30%, 15-70%) with Tests / Output.

- Editor: about 20 lines at 1280 × 800 with the console open, 23 at 1440 × 900; the whole
  height when the console is folded.
- Reading the problem and answering about it sit together; the editor keeps its full height.
- The dock takes about 170 px from the problem pane; long statements scroll inside the pane.
- Two splitters to build, both keyboard operable.

### B. Three columns: problem | editor | interviewer

- Each part has its own column, nothing is tabbed.
- At 1280 px the editor gets about 600 px and the problem and interviewer about 300 px each:
  examples wrap, and the interviewer column is mostly empty space between turns. Below about
  1200 px it does not work without collapsing a column, which brings back tabs anyway.

### C. Editor first, problem in a drawer, interviewer as a floating bar

- The largest editor of the three.
- The problem is hidden behind a toggle, but a candidate rereads the statement and examples
  constantly; a floating bar covers code. More clicks for the core loop.

### D. Keep the page, make the interviewer bar sticky at the bottom

- Smallest change to build.
- Still 2.5-2.8 screens of scrolling for problem, hints and tests; does not answer D-426.

**Recommendation: A.** It answers both measured problems (talking next to the code, a larger
editor) with the least hidden content, and the same shell serves the solo mode by leaving the
dock out. B and C stay possible later if you prefer them at the gate (question 1).

## 4. The solo mode

- **Where it lives** (D-548): a third Practice tab, *Solve problems*, next to Coach's pick and
  All options. All options › Coding gets a mode choice (Mock interview, Solo practice); a coding
  question's page offers *Solve on your own* next to *Practice in a mock interview*; the coach's
  pick may recommend a solo set. No new app navigation item.
- **List:** pattern (14 subcategories with runnable problems, with counts), difficulty, status
  (new, attempted, solved), only my level (on by default), search; status, last attempt and best
  time per problem; progress by pattern; *Start next problem* (weakest pattern first, easier
  first within it); *Solve in* (starting language) and *Timer* default.
- **Solving screen:** the round's layout without the dock, phases, silence nudge, voice or grade.
  Header: back to Problems, status, optional timer (off, stopwatch, countdown by difficulty),
  Show approach, Next problem. Problem / Hints / Attempts tabs. Submit is the primary action.
- **Result** (console tab after Submit): solved or not yet, examples and hidden tests passed,
  language, time, hints, first Submit or not; the reference complexity; all hints; *Review my
  solution* (on request, the grader job, comments by line and a complexity check, saved with
  the attempt); *Show reference solution (Python)* (question 3); Next problem; Solve again in
  another language.
- **Saving** (D-549): an attempt is a session in the library (`sessions/<id>/`, kind solo
  coding: code, runs, hints, time, result, review), written at the first edit or run. History
  lists it as *Solo coding*; Trends gets a separate solo card; plan items that ask for coding
  problems or a pattern drill count solved attempts; mock-round readiness uses graded mocks only.

What the round keeps that the solo mode drops: interviewer and transcript, phases, silence
nudge, voice answers, Pause and End, the hiring-signal grade and rubric, the independence cap
for hints.

## 5. Questions for you at the gate

1. **Round layout:** (a) two panes with the interviewer under the problem, as drawn; (b) the
   interviewer under the console on the right; (c) a full-width conversation bar at the bottom.
   *Recommended: (a).*
2. **Where the solo mode lives:** (a) a third Practice tab, as drawn; (b) its own navigation item
   "Coding"; (c) only from the question bank. *Recommended: (a).*
3. **Reference solution:** (a) never shown (034's rule today, D-533); (b) after your first
   Submit, recorded in the attempt, as drawn; (c) any time. *Recommended: (b).*
4. **Plan credit:** (a) solved solo problems count toward plan items that ask for coding
   problems, not toward readiness, as drawn; (b) no credit; (c) also toward coding readiness at a
   lower weight. *Recommended: (a).*
5. **Solo timer default:** (a) off, time always recorded, as drawn; (b) a countdown by difficulty
   (15, 25, 40 min). *Recommended: (a).*
6. **System design round:** give it the same one-window treatment later? Not in 036.
   *Recommended: yes, as a later feature.*

## 6. What 036 would build (rough scope)

Web
- A shared coding workspace: one-row header, two panes with draggable and keyboard splitters
  (separator role, arrow keys, Home and End, double-click resets), problem tabs, editor filling
  its pane, collapsible console with a status summary, narrow-window tab bar (below 1024 px or
  640 px tall) with the answer input pinned; pane sizes kept between sessions.
- The round on that workspace: phase stepper as a compact variant of `PhaseTracker`, an
  interviewer dock built from `InterviewerPane` and the answer area (one input per mode),
  silence tag in the dock; hints, problem, transcript as tabs; shortcuts Ctrl+Enter,
  Ctrl+Shift+Enter, Ctrl+Shift+M, F6, and a ? list.
- Practice: the *Solve problems* tab (filters, list, progress, Start next problem), the Coding
  mode choice in All options, *Solve on your own* on the coding question page, a solo kind in the
  coach's picks.
- The solo screen: header with timer and Show approach, Attempts tab, Result tab, review and
  (if approved) reference solution.

Server
- A solo coding session kind beside the round (reusing the coding draft, runs, hints and final
  evaluation; no interviewer, phases or nudge), with start, save, run, submit, hint, approach,
  review and leave routes; written at the first edit or run.
- Problem status (new, attempted, solved) and best time from the history facts; next-problem
  order from the Trends weakest patterns.
- History type *Solo coding*; a Trends solo card; plan items that count solved problems.
- The review job (a grader prompt file and schema; on request only; says what it sends) and, if
  approved, serving the Python reference after the first Submit.

Tests
- Unit: splitter keyboard and limits, status derivation, next-problem order, result summary.
- Route tests with the fake provider and fake runner.
- E2E (headless): the round at 1280 × 800 has no page scroll and shows the answer input beside
  the editor; the solo journey from the list to a solved Submit and its History row; a 360 px
  check and axe on both screens. Screenshots for the M11 gate.

Risks: the editor must fill a flex pane (height from the pane, not a fixed 22rem); the voice
controls must fit a compact dock; the solo session kind touches History, Trends and the plan, so
036 may need to split into two features if the test budget or size grows.

## 7. Self-review against the spec

Done in place of `/code-review` (no code changed).

| Spec item | Result |
|---|---|
| FR-001, FR-002: sections, primitives, markers and NOTES | `#live-coding` rewritten, `#coding-practice` added, `#setup` extended; each marker has a note (setup 13, round 11, solo 8); gate questions in `q` (rendered as a list) |
| FR-003: setup, flow, navigation | Third Practice tab, Coding mode choice, *Solo coding* lane in the flow map, Practice highlighted for the new screen |
| FR-004: README | Screens table rows and a v0.4 section |
| FR-005: design note | This file: measurements, four layouts, recommendation, 036 scope |
| FR-006: captures | `live-coding-1280x800.png`, `coding-practice-1280x800.png`, `setup-solve-problems-1280x800.png`, plus `live-coding-360.png` and `live-coding-with-notes-1440x900.png` |
| FR-007: opens and navigates | Headless check: all 22 screens show their notes, no script error, the older interactions (behavioral mic, bank search, feedback playback, tabs) still work |
| FR-008: no app change | Only `docs/` and `specs/` change; `npm run test:all` run once: 3554 unit and integration tests and 83 E2E passed, 0 skipped, 61.6 s (D-555) |
| FR-010, FR-011: one window, editor size | Full window at 1280 × 800 and 1440 × 900: page height equals the window for both coding screens; editor 20 and 23 lines (19 at first; the console default went from 34% to 30%) |
| FR-012 to FR-016: kept behaviors | Header, dock, one answer input, silence tag, hints, Run, Submit, Reset, seven languages and the not-set-up notice, splitters, regions, shortcuts, 360 px tabs: each drawn and noted |
| FR-020 to FR-026: solo mode | No interviewer, phases, nudge, voice or grade; list and filters; timer; Show approach; Result with complexity, review and reference; saving, History, Trends, plan |
| SC-003: at most six gate questions | Six |

Findings fixed during the review: the *Solve problems* pane had been nested inside *All
options* (missing closing tag), the solo status filter excluded the solved row it showed, the
result in the solo console was cut off (the console now grows when Result opens), the headers
and toolbars overflowed in the narrower frame shown beside the notes (the stepper now becomes a
phase menu and the header wraps below a mid width), and a script
name clashed with the behavioral screen's (it stopped every screen from rendering; caught by the
headless check).
