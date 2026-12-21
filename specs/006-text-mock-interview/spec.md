# Feature Specification: Typed mock interview

**Feature Branch**: `006-text-mock-interview`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 006-text-mock-interview (roadmap M2). Practice 'All options'
tab (type, level, persona, question source, length, feedback timing), live behavioral and
open-ended session by typing (streamed interviewer, follow-ups, scratchpad, STAR tracker), session
saved as Markdown. Screens: setup (Practice, notes 1-7) and live-behavioral (notes 1-7). Coach's
pick arrives in M4, voice in M5, system design and coding rounds in M7, grading in 007. Question
detail's 'Practice this question' becomes real. Sessions are folders
`sessions/<date>-<slug>/session.md` with front matter (including the `questions:` list D-041
counts for 'Never practiced') and a readable transcript, plus a scratchpad, written as the session
goes. The interviewer uses the 005 `interviewer` job; its behavior lives in prompt files. Seed
interviewer personas. E2E with the fake provider."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Which tab does Practice open on while "Coach's pick" has no recommendations (they arrive in
  M4)? → A: Both tabs are shown, but the screen opens on "All options"; "Coach's pick" holds a
  placeholder ("Recommendations from your coach arrive in M4") with a "See all options" button.
  Wireframe note 1 (Coach's pick first) applies from M4.
- Q: How does the app know whether an interviewer turn is a follow-up, the next question or the
  closing, so it can count questions and cap follow-ups? → A: The app drives the interview. Each
  message it sends after an answer (from a prompt file) says what the interviewer may do next:
  "follow up or ask question N: <text>", "ask question N: <text>" (no follow-ups left), "follow up
  or close", or "close". The interviewer starts its reply with a marker (`[[FOLLOW_UP]]`,
  `[[NEXT]]`, `[[END]]`) that the app removes before showing the text; a missing or wrong marker
  falls back to the app's own rule (follow-up only while follow-ups remain and the step allows
  it, else the next question, else closing).
- Q: Does "Practice this question" start the interview at once (as the wireframe link does) or
  open Practice prefilled? → A: It opens Practice's "All options" tab prefilled (type = the
  question's category, source = "This question"), so the person still sees and can change the
  persona, level and length; one press of "Start interview" begins.
- Q: How is the STAR answer-shape tracker decided: a fixed cue-phrase check in the app, or a
  model call per answer? → A: A fixed, deterministic cue-phrase check of the typed text, run in
  the browser as the person types (no AI call, no new AI job, no data leaves the machine).
  Its marks are a live aid only and are not saved in the session file.
- Q: The wireframe shows pushback as a 1-5 slider, but persona files (002) store
  low/medium/high; which scale does the setup use? → A: low / medium / high, defaulting to the
  persona's own value, shown as a three-option control; the session file stores the chosen value.

## User Scenarios & Testing *(mandatory)*

The user is the person preparing for interviews. Feature 005 gave the app an AI layer with an
`interviewer` job. This feature is the first one that uses it: the person chooses what to
practice, then holds a typed mock interview with an AI interviewer who asks questions from their
question bank, asks follow-ups and closes the interview. Everything said is kept as a plain
Markdown file in their library. Grading the session is the next feature (007); here an ended
session links to a "report coming" placeholder.

### User Story 1 - Set up and run a typed behavioral mock (Priority: P1)

The person opens Practice. The "All options" tab lets them choose the interview type (Behavioral,
People management or Open-ended), a level from the app's scale, an interviewer persona and how
hard it pushes back, where the questions come from, the length and when feedback comes. They
press "Start interview". A focused interview screen opens without the app navigation. The
interviewer greets them and asks the first question, its words appearing as they are produced.
The person types an answer and sends it. The interviewer either asks a follow-up about that
answer or moves on to the next question, and after the last question it closes the interview.
The header always shows the type, the persona, "Question N of M" and the time.

**Why this priority**: this is the product's core loop: practicing an interview with a realistic
interviewer. Without it nothing in M2 has value.

**Independent Test**: with the fake AI provider scripted to ask one question, one follow-up and a
closing line, set up a one-question behavioral session, answer twice, and see the closing line
and an "Interview complete" state.

**Acceptance Scenarios**:

1. **Given** the Practice screen, **When** it opens, **Then** the "All options" tab is shown with
   a type, a level, a persona, a question source, a length and a feedback timing already chosen,
   so "Start interview" works without changing anything.
2. **Given** a valid setup, **When** the person presses "Start interview", **Then** the live
   screen opens, the app navigation is hidden, and the interviewer's first message streams in
   and contains the first question.
3. **Given** the interviewer has asked a question, **When** the person types an answer and
   presses "Send answer" (or Ctrl+Enter), **Then** the answer appears in the conversation, the
   answer box clears and is disabled while the interviewer replies, and the reply streams in.
4. **Given** the interviewer asked two follow-ups on the current question, **When** the person
   answers the second follow-up, **Then** the interviewer moves to the next question (no third
   follow-up).
5. **Given** the last question has been answered and the interviewer has no follow-up, **When**
   the interviewer replies, **Then** it closes the interview, the answer box is replaced by
   "Interview complete" and a "See your session" button.
6. **Given** a session whose length is in minutes, **When** the time runs out, **Then** the
   header shows "Time's up" and the interviewer closes after the current answer instead of asking
   a new question.

---

### User Story 2 - Every session is a readable file, saved as it goes (Priority: P1)

As soon as a session starts, a folder `sessions/<date>-<slug>/` appears in the library with a
`session.md` file: front matter with the setup, the AI provider, model and effort used, the start
time and the ids of the questions asked so far, then the transcript in readable Markdown. Every
message, answer, pause and the end are written to the file when they happen. A `scratchpad.md`
next to it holds the person's private notes.

**Why this priority**: constitution IV makes files the source of truth, grading (007) and
history (008) read these files, and the "Never practiced" collection already counts the
`questions` list (D-041).

**Independent Test**: run a session through the API with the fake provider, kill nothing, and
read `session.md` after each turn: it parses with the session schema and contains every message
so far; after the end it has an end time.

**Acceptance Scenarios**:

1. **Given** a started session, **When** the interviewer asks the first question, **Then**
   `session.md` lists that question's id under `questions` and the transcript contains the
   interviewer's words.
2. **Given** a session in progress, **When** the person sends an answer, **Then** the answer is
   in `session.md` before the interviewer's reply begins.
3. **Given** a question practiced in a session, **When** the person opens the "Never practiced"
   collection, **Then** that question is no longer in it.
4. **Given** a `session.md` edited by hand with a bad field, **When** the app reads it, **Then**
   the problem names the file and the field.

---

### User Story 3 - Practice one question from its detail page (Priority: P2)

On a behavioral, people management or open-ended question's detail page, "Practice this
question" is now available. It opens Practice with that question as the source and its category
as the type; the person presses "Start interview" and practices just that question. For system
design and coding questions the button stays unavailable with "Coming in M7".

**Why this priority**: the shortest path from reading a question to practicing it; it replaces
the D-038 placeholder.

**Independent Test**: from a behavioral question's detail page, press "Practice this question",
then "Start interview"; the live screen asks that question and `session.md` lists its id.

**Acceptance Scenarios**:

1. **Given** a behavioral question's detail page, **When** the person presses "Practice this
   question", **Then** Practice opens with type Behavioral and source "This question: <title>".
2. **Given** a coding question's detail page, **Then** "Practice this question" is unavailable
   and says "Coming in M7".

---

### User Story 4 - Pause, end early, scratchpad and answer shape (Priority: P2)

During the interview the person can pause (the clock stops and the answer box is disabled until
Resume), end the interview at any time (after a confirmation), and keep private notes in a
scratchpad that is saved with the session and never sent to the interviewer. For behavioral and
people management sessions an "Answer shape" panel marks Situation, Task, Action and Result as
the typed answer shows them, with a word count.

**Why this priority**: these make the session usable under real conditions but the core loop
works without them.

**Independent Test**: start a session, type notes in the scratchpad, pause and resume, type an
answer containing "the situation was", "my goal was", "I decided" and "as a result", see all four
marked, then end early; `scratchpad.md` holds the notes, `session.md` has an end time, and the
fake provider never received the notes.

**Acceptance Scenarios**:

1. **Given** a running session, **When** the person presses Pause, **Then** the clock stops, the
   answer box is disabled and the button reads Resume; Resume continues from the same time.
2. **Given** a running session, **When** the person presses "End interview" and confirms,
   **Then** the session's end is recorded and the session-ended page opens, with what was
   covered, the file location, and the feedback report shown as coming in the next feature.
3. **Given** notes in the scratchpad, **When** a moment passes or the session ends, **Then**
   `scratchpad.md` holds the notes, and no message sent to the AI contains them.
4. **Given** a behavioral session, **When** the typed answer names a situation, a task, actions
   and a result, **Then** each of S, T, A and R is marked; the marks reset for each new question.

---

### User Story 5 - AI failures are plain and recoverable (Priority: P2)

If the interviewer's CLI fails (not installed, signed out, usage limit, timeout, bad output,
crash), the live screen shows the plain message from 005 and a "Try again" button. Nothing the
person typed is lost; trying again resends the same step. The app never switches to another
provider or model.

**Why this priority**: constitution V; real CLIs fail, and a lost answer would be painful.

**Independent Test**: script the fake provider to fail the second interviewer turn; send an
answer, see the failure message and "Try again"; script success; Try again shows the reply and
the answer appears once in the transcript.

**Acceptance Scenarios**:

1. **Given** the interviewer's reply fails, **When** the failure arrives, **Then** any partial
   reply disappears, the plain failure message and "Try again" show, and the person's answer
   stays in the conversation and the file.
2. **Given** a failure, **When** the person presses "Try again" and the provider works, **Then**
   the interviewer's reply streams in and the session continues where it was.

---

### Edge Cases

- No interviewer personas in either root: Practice explains that personas are files in
  `personas/` and Start is unavailable.
- No library folder configured: Start explains that sessions are saved to the library and links
  to Settings.
- The chosen source has no questions for the type and level: Start answers "No questions match
  this choice" naming the source, and nothing is created.
- The source has fewer questions than the length asks for: the session uses the ones there are
  and the header says "Question N of <that count>".
- A collection mixes categories: only its questions in the type's category are used.
- The person reloads the live page: the session's transcript, state and clock come back; a reply
  in progress finishes on the app server and shows when it completes.
- The app server restarted during a session: the live page shows the transcript saved so far and
  explains that the session was interrupted and cannot continue; its file stays, with status
  `interrupted`.
- An empty or whitespace-only answer cannot be sent; answers longer than 20,000 characters are
  refused with a message.
- Two sends at once (double click): the second is refused; one answer is recorded.
- The interviewer's reply does not follow the turn protocol: the app decides the next step
  itself (follow-up only while follow-ups remain, else the next question, else closing).
- Text in an answer that looks like a transcript heading is kept as written and does not break
  reading the file back.
- Two sessions started the same minute with the same setup get different folders.

## Requirements *(mandatory)*

### Functional Requirements

**Practice screen (wireframe `setup`)**

- **FR-001**: Practice MUST show two tabs, "Coach's pick" and "All options". In this feature
  "Coach's pick" holds a placeholder saying recommendations arrive in M4 with a button to "See all
  options"; the screen opens on "All options".
- **FR-002**: The interview type MUST be chosen from the taxonomy's categories, with each
  category's description. Behavioral, People management and Open-ended (and any category the
  person added to their taxonomy) are available; System design and Coding show "Coming in M7";
  a "Full loop" option shows "Coming in M8".
- **FR-003**: The level MUST be chosen from the app scale's levels, grouped by track (EM, IC).
  "Practice for" shows "Generic level only" with "Practice for a role arrives in M3".
- **FR-004**: The interviewer MUST be chosen from the personas of kind `interviewer` (built-in and
  library), and the pushback (low, medium, high) MUST default to the persona's own and be
  changeable.
- **FR-005**: The question source MUST be one of: a category (the whole type category or one of
  its subcategories), a collection (including "Never practiced"), one question, or random.
  Questions from a category or random source MUST match the chosen level (a question with no
  levels matches any level, D-026). Selection MUST put never-practiced questions first, then the
  rest in random order.
- **FR-006**: The length MUST be either a number of questions (1, 3 or 5) or minutes (15, 35, 45
  or 60). A minutes length plans one question per started 10 minutes (15 → 2, 35 → 4, 45 → 5,
  60 → 6).
- **FR-007**: Feedback timing MUST offer "At the end" (chosen) and show "After each answer" and
  "Live coach hints" as unavailable, with when they arrive (007 and M4).
- **FR-008**: "Answer by" MUST show Typing (chosen); Push to talk and Hands-free are unavailable
  with "Coming in M5".
- **FR-009**: The screen MUST say what leaves the machine: typed answers go to the AI provider
  set for the Interviewer job in Settings; the scratchpad stays on this computer.
- **FR-010**: "Start interview" MUST create the session and open the live screen; a refusal
  (no library, no matching questions, unavailable type, invalid setup) MUST show its message
  next to the button without leaving the screen.

**Question detail**

- **FR-011**: "Practice this question" MUST open Practice prefilled with that question as the
  source and its category as the type, for categories available in FR-002; for system design and
  coding it MUST stay unavailable with "Coming in M7". The "Coming in M2" badge goes.

**Live session (wireframe `live-behavioral`)**

- **FR-012**: The live screen MUST hide the app navigation (focus mode) and show a header with
  the type, the persona, "Question N of M", the time (a countdown for minute lengths, elapsed time
  otherwise), Pause/Resume and "End interview".
- **FR-013**: The interviewer's turns MUST appear progressively as text while they are produced,
  and MUST be announced to screen readers once complete.
- **FR-014**: The first interviewer turn MUST greet the person and ask the first planned
  question. After each answer the interviewer MUST either ask a follow-up about it, move on to
  the next planned question, or close the interview; the app MUST allow at most 2 follow-ups per
  question, MUST move on when they are used, and MUST ask for the closing turn after the last
  question or once a minutes length has run out.
- **FR-015**: The interviewer's behavior (persona, type guidance, level, pushback, follow-up
  policy and turn instructions) MUST come from prompt files in `prompts/interviewer/`; a type
  without its own guidance file MUST use the default guidance file.
- **FR-016**: The person MUST type answers in a labelled box and send with "Send answer" or
  Ctrl+Enter (Cmd+Enter on macOS); empty answers cannot be sent; the box is disabled while the
  interviewer replies, while paused and after the interview ends.
- **FR-017**: Voice answering MUST show as unavailable ("Voice answers arrive in M5").
- **FR-018**: For behavioral and people management sessions, an "Answer shape" panel MUST mark
  Situation, Task, Action and Result from the answers to the current question (including the text
  being typed) using fixed cue phrases, and show the word count; marks reset when a new question
  starts. Open-ended sessions show the word count only.
- **FR-019**: A scratchpad MUST be available during the session, saved to the session folder
  within about a second of typing stopping and when the session ends, and MUST never be sent to
  the AI.
- **FR-019a**: The interviewer's replies MAY start with a turn marker (`[[FOLLOW_UP]]`,
  `[[NEXT]]`, `[[END]]`); the app MUST remove it before showing or saving the text and MUST
  decide the turn's kind by the rule in FR-014 when the marker is missing or not allowed.
- **FR-020**: Pause MUST stop the clock and disable answering until Resume; paused time MUST NOT
  count toward a minutes length. Pause is unavailable while the interviewer is replying.
- **FR-021**: "End interview" MUST ask for confirmation, record the end, close the interviewer
  conversation and open the session-ended page. After the closing turn the session is complete
  and "See your session" opens the same page.
- **FR-022**: A failed interviewer turn MUST show the 005 plain failure message and "Try again";
  Try again MUST resend the same step (with the conversation so far, if the interviewer process
  had to be restarted). No other provider or model is ever tried.
- **FR-023**: Only one interviewer turn per session may run at a time; a second request while one
  runs MUST be refused without changing the session.
- **FR-024**: Reloading the live page MUST restore the transcript, the question number, the
  clock, the pause state and the scratchpad.

**Session-ended page**

- **FR-025**: The session-ended page MUST show the type, persona, level, how many questions were
  asked, the duration, the session file's location, a "Feedback report" placeholder saying
  grading arrives in the next feature, and links back to Practice and to practice again with the
  same setup.

**Session files (constitution IV)**

- **FR-026**: Each session MUST be a folder `sessions/<YYYY-MM-DD>-<slug>/` in the library, its
  name being the session id; the slug comes from the type and persona, with a number added when
  the folder exists.
- **FR-027**: `session.md` MUST have YAML front matter with: `id`, `started`, `ended` (when
  ended), `status` (`active`, `completed`, `ended-early`, `interrupted` when read back with no end
  and no live session), `type`, `level`, `persona`, `pushback`, `feedback`, `length`, `source`,
  `ai` (provider, model, effort used), `paused_ms`, and `questions` (ids of the questions asked so
  far, in order). Its body MUST be the transcript as readable Markdown: one section per question
  with its title, the interviewer's and the person's messages in order, and a closing section.
- **FR-028**: The files MUST be rewritten (atomically) after every change: session start, each
  interviewer turn, each answer, pause, resume, end; a scratchpad change rewrites
  `scratchpad.md`.
- **FR-029**: Reading a session file MUST validate it against the session schema, with problems
  naming the file and the field; the transcript MUST read back to the same messages it was
  written from.
- **FR-030**: The seed content MUST include interviewer personas matching the wireframe: Friendly
  recruiter (low pushback), Hiring manager (medium), Bar raiser (high) and Staff engineer
  (medium).

### Key Entities

- **Practice setup**: type (category id), level id, persona id, pushback, question source (kind
  plus category/subcategory, collection id or question id), length (questions or minutes),
  feedback timing.
- **Session**: id (folder name), setup, the AI choice used, planned questions, questions asked,
  transcript, status, start and end times, paused time, scratchpad.
- **Transcript entry**: who (interviewer or you), kind (question, follow-up, answer, closing),
  question number, text, time.
- **Interviewer persona**: name, pushback, description (002 persona file, kind `interviewer`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From opening Practice, a person can be answering the first question in under 30
  seconds with the defaults and three actions or fewer.
- **SC-002**: The first words of each interviewer turn appear within 1 second of the provider
  producing them (no waiting for the whole turn).
- **SC-003**: Stopping the app at any moment loses at most the interviewer turn being produced;
  every sent answer and every completed turn is in the session file.
- **SC-004**: 100% of session files the app writes read back with the session schema to the same
  transcript.
- **SC-005**: No message sent to the AI contains scratchpad text.
- **SC-006**: Every AI failure kind shows its plain message and a working "Try again", with no
  answer lost.

## Assumptions

- The interviewer conversation, its streaming and typed failures come from feature 005's AI layer
  (`forJob('interviewer').openConversation`); this feature adds no AI job.
- Personas, the taxonomy, the scale, collections and questions come from the 002 content index;
  "Never practiced" is 003's smart collection, computed from session files (D-041).
- Sessions live only in the library folder, never in the built-in `content/`.
- Grading, the feedback report and "after each answer" feedback are feature 007; the sessions
  list is 008. Coach's pick and coach hints are M4, voice M5, story suggestions M6, system design
  and coding live screens M7, full loop M8, roles M3.
- A session cannot continue after the app server restarts (the interviewer conversation lives in
  the server); its file stays and reads back as `interrupted`.
- One person uses the app on one machine; only one live session at a time is expected, but more
  are not prevented.
