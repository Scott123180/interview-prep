# Feature Specification: Feedback report

**Feature Branch**: `007-feedback-report`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 007-feedback-report (roadmap M2): grading against rubric
files (structured output), hiring signal, per-question review with highlights, stronger outline
from your own answer, next steps, retry. Wireframe screen `feedback` (notes 1-6). Seed rubric
files (behavioral EM and IC, people management, leadership and strategy, a generic open-ended /
technical depth one). One structured call per session through the `grader` job, prompts in
prompts/grader/, quotes checked against the transcript. Report saved as
`sessions/<id>/feedback.md`, validated at load. Progress while grading, typed failures with Try
again and no fallback, AI-inferred label with rubric and model, Retry this question through 006's
Practice prefill. 'After each answer' feedback stays disabled unless it fits simply. Spoken
feedback, audio replay, save as story, plan next steps with Undo and Debrief with coach are out
of scope."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Where is the report saved: `report.md` (architecture), `report.json` (wireframe README) or
  `feedback.md` (feature brief)? → A: `sessions/<id>/feedback.md`, one Markdown file with YAML
  front matter, next to `session.md`; the architecture's file name is updated to match.
- Q: Does "Grade again" keep the old report as a versioned copy, or overwrite it after the
  person confirms? → A: Overwrite after an explicit inline confirmation ("Replace the current
  report?"); a failed re-grade leaves the old file untouched. No versioned copies.
- Q: Which labels does the six-step hiring signal use: the wireframe's (Strong no, No, Lean no,
  Lean hire, Hire, Strong hire) or yes/no wording? → A: The wireframe's labels, stored as ids
  `strong-no`, `no`, `lean-no`, `lean-hire`, `hire`, `strong-hire`, and shown with the level
  ("Lean hire at Senior EM").
- Q: Is "After each answer" feedback (disabled in 006, D-084) enabled now? → A: No. It needs a
  second grading path inside the live interview (a grader call between turns and an inline panel);
  it stays shown as unavailable with a note that it arrives later.
- Q: Which part of `feedback.md` is the source of truth when a person edits it by hand? → A: The
  front matter. The body is a readable rendering regenerated on every save, and the app does not
  read it back; the body starts with a comment saying so.

## User Scenarios & Testing *(mandatory)*

The user is the person preparing for interviews. Feature 006 lets them hold a typed mock interview
that is saved as a Markdown session in their library. This feature turns that session into a
feedback report: an AI grader scores it against a rubric that lives as a file, gives a hiring
signal for the level they practiced at, reviews each answer with highlighted passages, outlines a
stronger version of their own answer and lists a few next steps. The report is saved next to the
session as a readable file.

### User Story 1 - Get a graded report when a mock ends (Priority: P1)

The person ends a typed mock interview and opens their report. The app grades the session and
shows the hiring signal on the six-step scale with a two-sentence summary, the rubric scores with
the evidence behind them, a review of each question and the next steps. The report says it was
inferred by AI and names the rubric and the model that graded it.

**Why this priority**: The report is the payoff of a mock interview; without it practice has no
feedback loop.

**Independent Test**: Run a one-question mock with the fake provider scripted to return a grade,
end it, open the report, and check the hiring signal, a rubric score, a highlighted passage and
the next steps, and that `feedback.md` exists next to `session.md`.

**Acceptance Scenarios**:

1. **Given** a session that ended with at least one answer and no report, **When** the person
   follows the link from the end of the live session, **Then** grading starts on its own and the
   screen shows what is happening until the report appears.
2. **Given** a finished grade, **When** the report shows, **Then** it has the hiring signal (one
   of Strong no, No, Lean no, Lean hire, Hire, Strong hire) for the session's level, a summary of
   at most two sentences, one 1-5 score per rubric dimension with at least the dimension's name,
   and 2-4 next steps.
3. **Given** a finished grade, **When** the report shows, **Then** it is labeled as AI-inferred
   and names the rubric, the provider, the model and the effort used.
4. **Given** a finished grade, **When** the person opens the session folder, **Then**
   `feedback.md` holds the scores, signal, rubric id and AI settings in its front matter and a
   readable report in its body.

---

### User Story 2 - Review each answer and see a stronger version of it (Priority: P1)

For each question the person answered, the report shows their own answer with highlighted
passages (strong in green, vague in amber, filler in red, each also labeled in words), the
grader's strengths, gaps and comment, a 1-5 score, and a stronger answer outline built from the
facts of their own answer. Questions scored below 4 are open; 4 and above start collapsed.

**Why this priority**: Specific, quoted feedback on one's own words is what makes the report
actionable.

**Independent Test**: With a scripted grade of two questions (scores 2 and 4), the first question's
review is open and shows its highlighted quote and outline; the second is collapsed.

**Acceptance Scenarios**:

1. **Given** a grade with highlights, **When** the person reads a question's review, **Then** each
   highlighted passage is a passage of their own answer, marked as strong, vague or filler in
   colour and in text.
2. **Given** a question scored below 4, **When** the report opens, **Then** its review is
   expanded; a question scored 4 or 5 is collapsed and can be expanded.
3. **Given** a question review, **When** the person reads the stronger outline, **Then** it lists
   the parts of a better answer in their own facts, and marks what they still need to add.

---

### User Story 3 - Retry a question (Priority: P2)

From a question's review, "Retry this question" opens Practice with that question chosen and the
same level, interviewer and pushback as the graded session, set to one question, ready to start.
"Open question" opens the question's detail page.

**Why this priority**: Retrying the weak answer right away closes the loop, but the report is
useful without it.

**Independent Test**: From a report, press Retry this question; Practice opens with "This
question" chosen and the question selected; Start begins a one-question interview.

**Acceptance Scenarios**:

1. **Given** a report, **When** the person presses Retry this question, **Then** Practice opens
   with the question as the source, length one question, and the session's level, persona and
   pushback.
2. **Given** a question that no longer exists in the library, **When** the report shows, **Then**
   the review still shows, Open question is not offered and Retry opens Practice without the
   question prefilled.

---

### User Story 4 - Grading fails, or grading again (Priority: P2)

When the grader fails (CLI missing, not signed in, usage limit, timeout, unusable answer), the
report screen shows the plain typed message and a Try again button; nothing is saved and no other
provider or model is tried. A session opened from a link that has no report offers "Grade this
session". A session that already has a report offers "Grade again", which replaces the saved
report only after the person confirms.

**Why this priority**: Failures must be recoverable and saved reports must not be lost by
accident.

**Independent Test**: Script the grader to fail with `usage_limit`; the screen shows the usage
limit message and Try again; after fixing the script Try again produces the report.

**Acceptance Scenarios**:

1. **Given** a grading failure, **When** the screen updates, **Then** it shows the failure's
   plain message and Try again, and no `feedback.md` is written.
2. **Given** a grader answer whose quotes mostly do not occur in the answers, **When** grading
   finishes, **Then** it is treated as an unusable answer (with Try again), not saved.
3. **Given** a session with a report, **When** the person presses Grade again, **Then** the app
   asks to confirm; Cancel keeps the report, Replace grades again and overwrites it on success.
4. **Given** a session link with no report, **When** the screen opens, **Then** it shows the
   session's facts and a "Grade this session" button and makes no AI call until pressed.

---

### User Story 5 - Rubrics are files the person can read and change (Priority: P3)

The app ships rubric files for behavioral interviews (EM and IC), people management, leadership and
strategy, and a generic open-ended / technical depth rubric. Each dimension describes what it
measures, what is expected at each level of the scale and the observable signals of a strong
answer. A session is graded against the rubric its questions name, else the interview type's
default rubric for the level's track (EM or IC), else the generic rubric. A rubric in the library
with the same id replaces the built-in one.

**Why this priority**: Grading quality depends on the rubric; keeping it as data lets the person
tune it without code.

**Independent Test**: Load the built-in content with no issues; a behavioral session at Senior EM
uses the EM behavioral rubric, at Staff the IC one, and a session whose question names
`leadership-strategy` uses that rubric.

**Acceptance Scenarios**:

1. **Given** the built-in content, **When** the app loads it, **Then** all five rubrics load with
   no validation issues.
2. **Given** a library rubric file with a missing field, **When** the app loads it, **Then** the
   problem names the file and the field.

### Edge Cases

- A session with no answers (ended before the first answer): nothing to grade; the screen says so
  and offers Practice again, no AI call.
- A session still running: the report screen says to end the interview first.
- An interrupted session (app restarted mid-interview): it can be graded from what was saved.
- A question asked but not answered (ended early): it is left out of the grading and the review.
- The grader returns a dimension the rubric lacks: ignored. It leaves out a rubric dimension or an
  answered question: unusable answer (Try again).
- A quote that differs from the answer only in spacing, quote marks or letter case is repaired to
  the exact passage; one that does not occur is dropped; if more than half of all quotes are
  dropped the answer is unusable.
- `feedback.md` edited by hand into an invalid state: the screen shows the problem naming the file
  and field, and offers Grade again (with confirmation).
- The rubric file changed after grading: the report shows the saved dimension names and scores;
  it does not need the rubric to display.
- The person leaves the screen while grading: grading finishes and is saved; coming back shows
  progress again or the finished report.
- Two grading requests for the same session at once: the second joins the first; only one grader
  call is made.
- No library folder chosen: the screen explains sessions need a library (as in 006).

## Requirements *(mandatory)*

### Functional Requirements

**Rubrics**

- **FR-001**: The built-in content MUST include five rubric files: behavioral for engineering
  managers, behavioral for individual contributors, people management, leadership and strategy,
  and generic open-ended / technical depth. Each dimension MUST have a name, a description, an
  expectation for each level of its track(s) on the scale, and a list of observable signals.
- **FR-002**: A rubric MAY list the tracks it serves (EM, IC; default both). Rubric files keep
  002's validation: problems name the file and the field.
- **FR-003**: A session's rubric MUST be chosen as: the rubric named by most of the answered
  questions (the earliest on a tie), when it exists; otherwise a rubric for the session's interview
  type and the level's track, preferring the one whose id equals the type; otherwise the generic
  rubric. The choice is recorded in the report.

**Grading**

- **FR-004**: Grading MUST make exactly one structured call per session through the `grader` AI
  job, with its system prompt and request built from files in `prompts/grader/`. The request
  contains the rubric, the level and its summary, the interview type, each answered question with
  its signals, and the transcript of those questions. The scratchpad is never sent.
- **FR-005**: The grader's answer MUST be validated against a schema: a hiring signal (six steps),
  a summary, one 1-5 integer score per rubric dimension with a comment and evidence quotes, one
  review per answered question (1-5 score, strengths, gaps, comment, highlights with a kind of
  strong / vague / filler, a stronger outline of 2-6 labeled points) and 2-4 next steps.
- **FR-006**: Every evidence quote and highlight MUST be a passage of the candidate's answers (for
  highlights: answers to that question). A quote that matches after normalizing whitespace, quote
  marks and case is replaced by the exact passage; a quote that does not occur is dropped; when
  more than half of all quotes are dropped the answer is treated as unusable.
- **FR-007**: A grader failure MUST be shown with its typed plain message and a Try again action;
  the app never retries with another provider or model and saves nothing.
- **FR-008**: Grading MUST run to its end on the server even if the screen is closed, and a second
  request while grading joins the running one.

**Report file**

- **FR-009**: A successful grade MUST be saved as `sessions/<id>/feedback.md`: YAML front matter
  holding the session id, grading time, level, rubric id and name, provider, model and effort,
  signal, summary, dimension scores with evidence, question reviews and next steps; then a
  readable Markdown body generated from it (the app reads only the front matter back).
- **FR-010**: Reading `feedback.md` MUST validate its front matter; a problem names the file and
  the field.
- **FR-011**: Grading a session that already has a report MUST require explicit confirmation and
  then overwrite the file on success; a failed re-grade keeps the old report.

**Screen**

- **FR-012**: The feedback screen (`/feedback/<session id>`) MUST show the session's type, level,
  persona, question count and duration; then the report, or the grading state.
- **FR-013**: Arriving from the end of a live session with no report MUST start grading
  automatically; arriving any other way with no report MUST offer "Grade this session" and make no
  AI call until pressed.
- **FR-014**: While grading, the screen MUST show a progress indicator with the step (preparing,
  grading with the named model, checking quotes, saving), announced to screen readers.
- **FR-015**: The report MUST show the hiring signal on a six-step scale with the chosen step
  marked in text (not only colour) and the level it applies to, the summary, and the rubric
  dimensions as 1-5 bars with numbers; each dimension's evidence and comment can be shown.
- **FR-016**: The report MUST be labeled "AI-inferred" with the rubric name, provider, model,
  effort and grading date.
- **FR-017**: Each answered question MUST have a review section: title and score, the person's
  answers with highlights (colour plus a text label), strengths, gaps, comment, stronger outline,
  and the actions Retry this question and Open question. Sections with a score below 4 are open
  by default.
- **FR-018**: "Retry this question" MUST open Practice prefilled with that question as the source,
  one question, and the session's level, persona and pushback.
- **FR-019**: The report MUST list 2-4 next steps. Adding them to a plan is not offered (M4).
- **FR-020**: The session saved screen of 006 is replaced by this screen; the live screen's end
  link leads here and starts grading.
- **FR-021**: The screen MUST work by keyboard and screen reader and at 360 px width, with one
  primary action (Grade this session, Try again, or Retry this question on the weakest answer).

**Feedback timing**

- **FR-022**: "After each answer" feedback timing stays unavailable (as in 006), with its note
  updated to say per-answer feedback arrives in a later feature; only "At the end" is offered.

### Key Entities

- **Rubric**: a file with an id, name, description, interview types (categories) it grades, the
  tracks it serves, and dimensions (id, name, description, per-level expectations, signals).
- **Grade (grader answer)**: the structured answer of one grader call, before quote checks.
- **Feedback report**: the checked grade plus the session id, grading time, level, rubric and AI
  settings; stored as `feedback.md`.
- **Question review**: per answered question: number, question id and title, score, strengths,
  gaps, comment, highlights (quote + kind + optional note), stronger outline (label + text points).
- **Grading state**: per session: none, grading (with step), failed (typed failure), or ready.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After ending a mock, the person reaches a report with a hiring signal, rubric
  scores, at least one highlighted passage and next steps without any extra step beyond opening it.
- **SC-002**: 100% of quotes shown in a report occur word for word in the person's answers.
- **SC-003**: Every grading failure kind shows a plain message and a working Try again; no
  report file is written on failure.
- **SC-004**: A saved report reopens identically after an app restart, read only from its file.
- **SC-005**: Retrying a question takes one press from the report to a prefilled Practice screen
  and one more to start.

## Assumptions

- Sessions come from 006 (`session.md` with front matter and transcript); system design and
  coding sessions do not exist yet (M7).
- One grader call per session fits: sessions have at most six questions and answers are capped at
  20 000 characters each.
- The grader job may take minutes at high effort; the grading call is given 5 minutes.
- Plans, the coach, stories and voice do not exist yet; their wireframe controls are omitted.
- The grade is shown as AI-inferred; the person does not confirm or edit it in this feature.
