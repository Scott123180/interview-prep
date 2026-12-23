# Feature Specification: Coding round

**Feature Branch**: `021-coding-round`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 021-coding-round (milestone M7, roadmap row: CodeMirror editor,
local sandboxed test runner, hint ladder, silence nudge; screen live-coding). A live coding round in
the existing practice session (006), following 020's pattern: one problem, a phase tracker with
timers, a code editor with Python and TypeScript, a local runner that runs the problem's tests in a
sandboxed child process (Run: visible examples; Submit: visible and hidden tests, hidden shown as
counts only), a hint ladder (nudge, approach, pseudocode; each hint recorded and lowering the
independence score), a silence nudge after about 60 s without activity, the streamed interviewer
(voice from 016/017) that sees the problem, the code when it changed, the latest test results and
the phase. A coding rubric; the report shows test results, the complexity discussion and comments by
code line; History shows the final code read-only with the test results. Out of scope: other
languages, multi-round loops (023), container sandboxing, collaborative editing, a hosted judge."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-343 to D-347).

- Q: Does the interviewer see the code live as the person types, or only at certain moments
  (wireframe open question)? → A: At each answer: the screen saves pending code before sending, and
  the message carries the code (with line numbers) only when its hash changed since the interviewer
  last saw it, plus the latest run summary when it changed. No keystroke streaming and no extra
  interviewer turns on Run.
- Q: Which AI job writes the tailored hints of rung 3 and later, and do they enter the interview
  transcript? → A: One structured call through the existing `coach` job with the problem, the
  current code, the latest results and the prepared hint for that rung; the hint shows in the hints
  panel and the session's hint list, not in the interviewer transcript.
- Q: Is the silence nudge an AI interviewer turn or a template, and where is its threshold set? →
  A: A template (no AI call): a short line chosen in turn from `prompts/interviewer/coding-nudges.md`,
  added to the transcript as an interviewer follow-up and told to the interviewer with the next
  answer. The threshold (default 60 s, the wireframe's "about 60 s") is `silence_nudge_seconds` in
  the read-only app config `config/coding.yaml`, next to the runner limits.
- Q: Where are test results stored: in `session.md` front matter or a separate results file? →
  A: In `session.md` front matter (`coding.last_run` and `coding.final`): summaries, visible per-test
  detail with values and output cut to short limits, hidden tests as counts only; no extra file.
- Q: How do hints lower the grade: only through the grader's judgment, or with a fixed rule? →
  A: Both: the grader is told the hints and the rubric's independence dimension is anchored on them,
  and the app caps the independence score at 5 minus the hints used (minimum 1) after grading, so
  the effect is visible and predictable.

## User Scenarios & Testing *(mandatory)*

Coding rounds are part of almost every engineering loop, and Practice says "Coming in M7" for them
today. In a real round the candidate reads a problem, asks clarifying questions, explains an
approach, writes code while talking, runs it against examples, discusses complexity and edge cases,
and sometimes needs a hint. This feature gives the person that round: a problem pane with examples
and constraints, an editor in Python or TypeScript, Run and Submit buttons that really execute the
code on their own machine, a hint ladder, an interviewer who reads their code and test results and
asks about them, and a gentle prompt when they go quiet. Afterwards the grade uses a coding rubric,
shows which tests passed, comments on specific lines and counts the hints used. History shows the
final code.

### User Story 1 - Solve a problem in the editor and run its tests (Priority: P1)

The person picks Coding in Practice (or presses Practice this question on a coding problem) and
starts. The live screen shows the problem (statement, examples, constraints, difficulty), the
phases, an editor with the starter code in the chosen language, and the interviewer pane. They write
a solution, press Run and see each example test pass or fail with the actual and expected values,
anything their code printed, errors and the time taken. Submit also runs the hidden tests and shows
only how many of those passed.

**Why this priority**: Writing code that really runs against tests is the round; without it there
is only a conversation about code.

**Independent Test**: Start a coding session on a seed problem, type a correct solution, press Run
and see every example pass; press Submit and see "Hidden tests: N of N passed"; the session folder
holds the solution file.

**Acceptance Scenarios**:

1. **Given** Practice with Coding chosen, **When** the person starts, **Then** the live coding screen
   opens with the problem's statement, examples and constraints, the phases, the editor holding the
   starter code for the default language (Python), and the interviewer's opening turn streaming.
2. **Given** a correct solution, **When** the person presses Run, **Then** each visible example is
   listed as passed with its input, expected and actual value and time, and the header reads
   "N of N examples passed".
3. **Given** a wrong solution, **When** they press Run, **Then** the failing examples show expected
   and actual values; an exception shows its error message and the line.
4. **Given** any solution, **When** they press Submit, **Then** visible tests show in detail and
   hidden tests only as "Hidden tests: X of Y passed", with no inputs or values of hidden tests.
5. **Given** code with an infinite loop, **When** they run it, **Then** the run stops after the time
   limit with "Stopped after 5 s: your code took too long" and the tests finished before are shown.
6. **Given** code that prints a lot, **When** it runs, **Then** the shown output is cut at a limit
   with a note, and the app stays responsive.
7. **Given** Python is not installed, **When** Python is chosen, **Then** the screen says "Python
   not found" with guidance (install Python 3, or switch to TypeScript) and Run is not offered for
   Python; TypeScript always works.
8. **Given** the person switches language, **When** the editor changes, **Then** it shows that
   language's starter code (or what they wrote in it earlier this session); Reset restores the
   starter code after a confirmation.
9. **Given** the person types, **When** they pause, **Then** the code is saved automatically to the
   session folder; a reload restores the language, code and last results.
10. **Given** keyboard use, **When** the focus is in the editor, **Then** Tab indents, and Escape
    followed by Tab moves focus out of the editor; a hint says so.

---

### User Story 2 - The interviewer reads the code and the results (Priority: P1)

The interviewer greets the person, presents the problem and asks them to clarify it first. With
each answer it gets the current code when it changed since its last turn, the latest test results
when they changed, and the phase with its time. It asks about the approach, edge cases and
complexity, and steers through the phases Clarify, Approach, Code, Test, Complexity and Wrap-up.

**Why this priority**: The interviewer who reacts to the actual code is what separates a mock round
from a judge.

**Independent Test**: With the fake interviewer echoing the code's first line, change the code,
send an answer and see the reply quote it; send again without changes and the code is not resent.

**Acceptance Scenarios**:

1. **Given** changed code, **When** the person sends an answer, **Then** the message to the
   interviewer contains the code with line numbers and the language.
2. **Given** unchanged code and results, **When** they send another answer, **Then** neither is sent
   again.
3. **Given** a new run since the last turn, **When** they send an answer, **Then** the message holds
   the run's summary (passed counts, failing examples with expected and actual).
4. **Given** the phases and timeboxes (Clarify 5, Approach 5, Code 20, Test 7, Complexity 3,
   Wrap-up 5 for 45 minutes, scaled to the session), **When** the round runs, **Then** the tracker
   works as in 020 (Next phase, press a phase, time per phase, the interviewer may suggest moving on
   and the person accepts with Move on).
5. **Given** voice answers or the interviewer voice are on, **When** the round runs, **Then** the
   voice works exactly as on the other live screens.

---

### User Story 3 - Hint ladder (Priority: P2)

The hints panel says how many hints the problem has. "Reveal hint 1 of 3" shows the first hint (a
nudge); the next button reveals the next rung (approach, then pseudocode). The first two rungs come
from the problem file; later rungs are tailored to the person's current code by the coach. Every
hint is recorded with its time and shown in the report, and each one lowers the independence score.

**Why this priority**: Hints keep a stuck person practicing, and counting them keeps the grade
honest; the round works without them.

**Independent Test**: Reveal hint 1, see the problem's first hint and "Hints used: 1"; the session
file records the hint with its time; the report lists it.

**Acceptance Scenarios**:

1. **Given** no hints used, **When** the person presses "Reveal hint 1 of 3", **Then** the problem's
   first hint appears and the button reads "Reveal hint 2 of 3".
2. **Given** two hints used, **When** they reveal the third, **Then** the coach writes a hint based
   on their current code and the prepared hint; if the coach call fails, the prepared hint is shown
   with a note that a tailored hint was not available.
3. **Given** every hint used, **Then** the button is gone and the panel says all hints are shown.
4. **Given** hints used, **When** the session is graded, **Then** the report lists each hint with its
   time, and the independence score is at most 5 minus the hints used (never below 1).

---

### User Story 4 - Silence nudge (Priority: P2)

When the person has not typed, edited, run tests or sent anything for about 60 seconds, the
interviewer gently asks what they are thinking ("What are you thinking right now?"). A "Silent m:ss"
tag counts up next to the interviewer. No nudge comes while tests run, while the interviewer
replies, while paused or while the person types an answer, and at most one per silence.

**Why this priority**: Thinking out loud is graded in real rounds; the nudge trains it. The round
works without it.

**Independent Test**: In a running round, stay idle past the threshold (with a test clock) and see
the nudge appear as an interviewer line in the transcript, recorded with its time.

**Acceptance Scenarios**:

1. **Given** 60 s without activity, **When** the threshold passes, **Then** the interviewer pane
   shows a short nudge, which is spoken if the interviewer voice is on, and the session records it.
2. **Given** a test run in progress or the interviewer replying, **When** the threshold passes,
   **Then** no nudge appears.
3. **Given** a nudge was shown, **When** the person stays silent, **Then** no second nudge comes until
   they act again.
4. **Given** the person's next answer, **When** it is sent, **Then** the interviewer is told it nudged
   them.

---

### User Story 5 - Graded with a coding rubric, with tests and line comments (Priority: P1)

When the round ends, the report grades it with the seeded coding rubric (problem understanding,
approach and complexity, code quality, correctness and testing, communication, independence), with
expectations for every level of both tracks. The grader gets the transcript, the final code, the
final test results including hidden ones, the hints used and the phase timeline. The report adds a
tests panel, the complexity discussion, comments by code line, the hints used and a phase review.

**Why this priority**: The grade is what tells the person what to fix.

**Independent Test**: End a coding session with the fake grader and see the report's coding rubric,
"Examples 3 of 3, hidden 4 of 5", a comment pinned to a code line, the hints used and a phase row
per phase.

**Acceptance Scenarios**:

1. **Given** an ended coding session with an answer, **When** it is graded, **Then** the coding rubric
   is used and the report shows its six dimensions.
2. **Given** the person never pressed Submit after their last change, **When** the session ends,
   **Then** the app runs all tests once on the final code so the grade has hidden results.
3. **Given** the grade, **Then** the report shows the final code with line numbers and each grader
   comment next to its line (comments on lines that do not exist are listed below the code).
4. **Given** the grade, **Then** the report shows the complexity discussion (the grader's comment and
   the problem's reference complexity when given).
5. **Given** a session of another type, **Then** nothing about code, tests or hints appears.

---

### User Story 6 - Final code in History (Priority: P2)

The History session page shows the final code read-only, with syntax highlighting, and the final
test results next to the transcript.

**Acceptance Scenarios**:

1. **Given** an ended coding session, **When** its History page opens, **Then** the final code shows
   read-only in its language with the last results (examples and hidden counts).
2. **Given** a session whose solution file is missing, **Then** the page says no code was saved and
   still shows the transcript.

---

### Edge Cases

- The problem's function is missing or misnamed in the code: the run reports "Define a function
  named <name>" as a load error; no test passes.
- A syntax error: the run reports the error and line as a load error.
- The code tries to open a network connection, start a process or (TypeScript) write outside its
  temporary folder: the attempt fails with an error inside the run; the run completes otherwise.
- The code uses a lot of memory: the run stops with a memory error where the platform allows.
- Two runs at once: the second is refused until the first finishes.
- A run or code save after the session ended is refused.
- A coding question without a `coding:` block is not offered for coding rounds; Practice this
  question on one says it has no tests yet.
- TypeScript code using syntax the runner cannot strip (enums, namespaces): the run reports it.
- The session is graded without ever running code: the final evaluation at the end still runs.
- The tailored hint request fails: the prepared hint is shown and marked.

## Requirements *(mandatory)*

### Functional Requirements

**Practice and the session**

- **FR-001**: Practice MUST offer Coding as an interview type (no longer "Coming in M7"); Practice
  this question on a coding problem MUST prefill it. Only coding questions with a `coding:` block
  are planned for coding rounds.
- **FR-002**: A coding session MUST be a 006 practice session (same folder, file, transcript,
  statuses, pause, end, history, grading) with exactly one planned problem; default length 45 min.
- **FR-003**: The session MUST keep its coding state in `session.md` front matter: language, phase
  timeline, hints used (rung, time, text, source), silence nudges (time), the latest run and the
  final evaluation (summaries and visible per-test detail); the code is saved per language as
  `sessions/<id>/solution.py` and `sessions/<id>/solution.ts`.

**Problems**

- **FR-004**: A question file MAY carry a `coding:` block: function name; per language (python,
  typescript) a signature and starter code; visible example tests and hidden tests (arguments and
  expected value); constraints; 3-4 hints in escalating order; optional reference complexity; an
  optional comparison mode (exact, or any order for list results). It is validated at load with
  errors naming the file and field.
- **FR-005**: The seed content MUST include 6-8 original coding problems with `coding:` blocks across
  easy, medium and hard.

**Editor**

- **FR-006**: The editor MUST offer Python and TypeScript with syntax highlighting, a language
  picker, Reset to starter code (confirmed), and autosave shortly after typing stops; the editor
  code MUST load only on screens that show code.
- **FR-007**: The editor MUST be keyboard accessible: Tab indents and Escape then Tab leaves the
  editor, with a visible hint; it has an accessible name.

**Runner**

- **FR-008**: Run MUST execute the visible examples, Submit the visible and hidden tests, on the
  local machine in a child process started in a fresh temporary folder holding only the solution and
  the test harness, removed afterwards.
- **FR-009**: Each run MUST stop after 5 s wall clock (killing the process and its children), cap
  captured output (about 64 KB in total and 4 KB per test), limit memory where the platform allows,
  clear the environment to a minimal PATH, and block network access, child processes and (for
  TypeScript) file writes outside the temporary folder and reads outside it. Python is started
  isolated (no user site, no environment variables) with a harness that blocks sockets and
  subprocesses.
- **FR-010**: The result MUST report per visible test: input, expected, actual, passed, printed
  output, error and time; hidden tests only as counts; plus the status (completed, timed out, output
  limit, crashed, load error, runtime missing) with a plain message.
- **FR-011**: When Python cannot be found, the app MUST report a typed "Python not found" status
  with guidance; the screen shows it when Python is chosen.
- **FR-012**: One run at a time per session; runs are refused after the session ended.

**Hints and nudges**

- **FR-013**: Hints MUST be revealed one at a time; each is recorded with the elapsed time. Rungs 1
  and 2 are the problem's text; rung 3 and later ask the coach for a hint tailored to the current
  code (one structured call through the `coach` job; the hint is not part of the interview
  transcript), falling back to the prepared hint with a note when the call fails.
- **FR-014**: After the silence threshold (default 60 s, `silence_nudge_seconds` in
  `config/coding.yaml`) with no edits, runs, hint requests or
  answers, and while the interviewer is not replying, no test runs and the session is not paused,
  the interviewer MUST show a short templated nudge (from `prompts/interviewer/coding-nudges.md`,
  no AI call) recorded in the transcript as a follow-up and in the session; at most one nudge per
  silence. The screen shows the silent time.

**Interviewer**

- **FR-015**: The interviewer MUST use a coding prompt variant (files in `prompts/interviewer/`) that
  knows the problem (statement, signature, examples, constraints; never hidden tests or hints), the
  phases and the turn protocol.
- **FR-016**: Each answer's message MUST include the phase with its time, the code with line numbers
  when it changed since last sent (by hash), the latest run summary when it changed, the nudges
  since the last turn, and the instruction; a restarted conversation gets the code and results
  again.
- **FR-017**: Phases, timers, suggestions, the closing in Wrap-up or when time is up work as in 020;
  turns stream and may be spoken; answers may be typed or spoken.

**Grading and report**

- **FR-018**: A seed rubric `content/rubrics/coding.yaml` MUST define the six dimensions with
  expectations for every level of both tracks.
- **FR-019**: When a session ends with code changed since the last Submit, the app MUST run all
  tests once and record it as the final evaluation.
- **FR-020**: The grading request MUST include the final code with line numbers, the final results
  (visible detail, hidden counts), the hints used, the nudges and the phase timeline.
- **FR-021**: The grader MAY return comments by line, a complexity comment and a comment per phase;
  the report stores and shows the tests panel, the code with line comments, the complexity
  discussion, the hints used and the phase review. The independence score is capped at 5 minus the
  hints used (minimum 1).

**History**

- **FR-022**: History MUST show the final code read-only with highlighting and the final results.

**Quality**

- **FR-023**: The screen MUST be keyboard and screen-reader usable (labelled regions, results
  announced once per run, timers not announced each second) and stack at 360 px.
- **FR-024**: Runner tests MUST execute real tiny programs quickly; other tests use a fake runner and
  never load the editor library unless they need it.

### Key Entities

- **Coding problem** (`coding:` block of a question): function, languages with signature and
  starter, examples, hidden tests, constraints, hints, reference complexity, comparison.
- **Coding phase**: id, name, base timebox; six fixed phases.
- **Run result**: mode (run or submit), language, status, message, visible test results, hidden
  counts, output, duration, time.
- **Hint use**: rung, elapsed time, text, source (prepared or tailored).
- **Coding state** (per session): language, timeline, hints, nudges, latest run, final evaluation,
  hashes of the code and results last sent.
- **Coding review** (report): test summary, line comments, complexity comment, hints, phases.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person goes from Practice to running their first example in under 60 seconds.
- **SC-002**: A run of a seed problem's examples returns results in under 2 seconds on the developer
  machine; an infinite loop returns within 6 seconds.
- **SC-003**: A program attempting a network connection or a child process never succeeds in the
  runner tests.
- **SC-004**: Screens other than the coding screen, the coding report and History of a coding
  session download none of the editor code.
- **SC-005**: Every graded coding report shows all six dimensions, the test counts and the hints used.
- **SC-006**: The full test suite stays under 300 seconds.

## Assumptions

- The runner is best-effort process isolation for the person's own code on their own machine, not a
  security boundary against hostile code (recorded in `docs/decisions.md`).
- Phases and timeboxes are app structure; the interviewer's guidance lives in prompt files.
- TypeScript runs by stripping types (no type checking); JavaScript is valid TypeScript in practice.
- Silence is measured in the browser (edits, runs, hints, answers, recording); the nudge text is a
  template, not an AI call.
- The solution files are plain source files (the natural format for code), like 020's scene file.
