# Feature Specification: Live answer polish

**Feature Branch**: `026-live-answer-polish`

**Created**: 2026-12-30

**Status**: Draft

**Input**: Roadmap feature 026 (M9 Polish): "Live behavioral screen: show only the input for the chosen answer mode (push to talk, hands free or typing), not a voice panel plus a typed box; fix 'Words in this answer: 0'; make clear whether the delivery card is the current or the last answer; time to start answering (from the question to pressing record or typing) as a delivery metric in timed sessions, in the report and Trends; investigate and fix the intermittent 'The Claude Code CLI sent an answer the app couldn't use' on a behavioral grade (seen on Dec 30, the retry graded fine)." Screens: `live-behavioral`, `feedback` (the report's Delivery card), `history` (Trends tab).

## Source of the requirements

Your feedback after M8, logged in `docs/decisions.md` (source "M9 input"):

- **D-417**: "In a timed session the time taken to start answering (pressing record) matters, as it would in a real interview; measure it." ("the time I take to hit the record button is important. if we're really being realistic, and not just practicing, this is important too.")
- **D-418**: "The delivery card doesn't say whether it is the last answer or the current one."
- **D-419**: "'Words in this answer: 0' looks broken."
- **D-420**: "The answer-mode choice (push to talk, hands free, typing) sits above, yet two input boxes show although only one mode is on; show only the chosen one."
- **D-421**: "On the Dec 30 behavioral mock the first grade failed with 'The Claude Code CLI sent an answer the app couldn't use. Try again; if it keeps happening, choose another model in Settings.'; the second try graded fine; investigate."
- **D-416** (keep as is): "Answer shape is good, and the STAR tracker already lights up as parts are detected."

Wireframe `live-behavioral` notes that hold: (3) recording by push to talk, button or Space, idle → recording → transcribing → review; (4) review before send, hands free sends after a pause; (5) the answer shape tracker marks Situation / Task / Action / Result, plus answer length and filler count.

### What the D-421 investigation found

- The Dec 30 session (`sessions/2026-12-30-behavioral-hiring-manager/`) holds the successful second grade only. The first attempt's technical detail was printed to the app server's console and never saved, so it cannot be read back.
- The saved grade sits exactly at the limits the grader's answer format allows: 4 gaps for each question (limit 4), 6 outline points for each question (limit 6), 4 next steps (limit 4). The model pushes against those limits.
- An experiment with the Claude Code CLI (same flags as the app, a small model, a schema with a length limit the prompt could not meet) showed that the CLI checks the answer against the schema, the model retries, and it may then give up and end with an explanation in prose: the result says success but carries no structured answer. The app reads that as "an answer the app couldn't use".
- Conclusion: the most likely cause is an answer that went over one of the count or length limits (a 5th gap, a 7th outline point, a 5th next step or a long summary). The CLI rejected it, and the model ended without a structured answer. A retry usually lands inside the limits, which matches "the second try graded fine". Quote checks are an unlikely cause: the saved grade needed no quote repairs.

## Clarifications

### Session 2026-12-30

- Q: Which sessions measure time to start: only minute-length (countdown) sessions, or every session on the live behavioral layout? → A: Every session on the live behavioral layout (question-count and minute-length alike); all of them run a visible clock; design and coding rounds do not measure it.
- Q: In Push to talk, does time to start stop at the mic press or at the first heard word? → A: At the mic press ("the time I take to hit the record button", D-417); only Hands free, which starts listening by itself, uses the first heard word.
- Q: Does the automatic grading retry show on screen, or run silently? → A: It shows: the progress list gains a step "Asking again: the first answer couldn't be used", so a doubled wait is explained (FR-016).
- Q: Does the report show time to start per question, or only in the Delivery card? → A: Only in the Delivery card (average, and the longest with its question); per-question detail stays out of scope.
- Q: Is the Trends "Time to start" tile shown when the window has no voice answers (typed sessions only)? → A: Yes; the tile shows on its own next to the hint about answering out loud, since time to start applies to typed answers too.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One answer box for the chosen mode (Priority: P1)

During a live interview I choose how I answer (Push to talk, Hands free or Typing). The screen shows only the input for that choice: the microphone panel, with its review step, for the two voice modes, and the typed answer box for Typing. Switching the choice swaps the input at once.

**Why this priority**: Two answer boxes while only one mode is on is confusing in every voice session (D-420).

**Independent Test**: Start a session with Push to talk and see the microphone panel without a typed box. Switch to Typing and see the typed box without the microphone panel.

**Acceptance Scenarios**:

1. **Given** a live session answered by Push to talk or Hands free, **When** the interviewer has asked, **Then** the microphone panel is shown and no "Your answer" typed box is shown.
2. **Given** the same session, **When** I choose Typing, **Then** the typed box is shown, the microphone panel is gone, and text I typed earlier is still in the box.
3. **Given** a voice mode where the microphone fails (blocked, missing or unsupported), **When** the failure message shows, **Then** it tells me to choose Typing under "Answer by" instead of telling me to type in a box that is not there.
4. **Given** speech to text is unavailable, **When** the session opens, **Then** Typing is chosen and the typed box is shown (as today).

---

### User Story 2 - Time to start answering (Priority: P1)

In a real interview, how long I take to begin answering is noticed. The app measures, for every answer, the time from the moment the interviewer's question or follow-up has been fully delivered to the moment I start answering. It saves the time with the session, shows it on the live screen for my last answer, summarizes it on the report, and tracks it in Trends.

**Why this priority**: It is the one new measurement you asked for (D-417), and it makes practice closer to a real interview.

**Independent Test**: Start a session, wait a few seconds after the question, then press the mic (or type). After sending, the live screen shows "Time to start" for that answer, the session file records it, and the report's Delivery card shows the average and the longest.

**Acceptance Scenarios**:

1. **Given** Push to talk, **When** the question has been delivered and I press the mic 6 seconds later, **Then** that answer's time to start is about 6 s.
2. **Given** Typing, **When** I type my first character 4 seconds after the question was delivered, **Then** that answer's time to start is about 4 s.
3. **Given** Hands free, where listening starts by itself, **When** my first word is heard 3 seconds into the listening, **Then** that answer's time to start is about 3 s.
4. **Given** the interviewer voice is on, **When** the question is still being spoken, **Then** the time does not run until the voice finishes. Pressing the mic before the voice finishes counts as 0 s.
5. **Given** I pause the interview while the time is running, **When** I resume, **Then** the paused time is not counted.
6. **Given** a finished session with timed answers, **When** I open its report or its History page, **Then** the Delivery card shows the average time to start and the longest one (with its question), for typed sessions too.
7. **Given** sessions with timed answers in the last 30 days, **When** I open History › Trends, **Then** a "Time to start" tile shows the average for the window and its change against the 30 days before.

---

### User Story 3 - A clear answer shape panel (Priority: P2)

The Answer shape panel tells me how long my answer to the current question is in words, never a "0" that looks broken. Its Delivery block says whether it describes the answer I am reviewing now or my last answer that was already sent.

**Why this priority**: It fixes two things that look broken (D-418, D-419) on a panel you use in every session.

**Independent Test**: Send a voice answer. The panel keeps the word count for the current question and labels the Delivery block "Last voice answer". Record again: the block reads "This answer (not sent yet)".

**Acceptance Scenarios**:

1. **Given** no answer yet to the current question, **When** I look at the panel, **Then** it says "No answer yet for this question" instead of "Words in this answer: 0".
2. **Given** I sent an answer to the current question, **When** the interviewer asks a follow-up, **Then** the panel shows the words for this question so far (sent answers plus what I am typing or reviewing).
3. **Given** a voice answer in review, **When** the Delivery block shows, **Then** its heading says it is this answer, not yet sent.
4. **Given** no answer in review and at least one answer sent, **When** the Delivery block shows, **Then** its heading says it is the last voice answer and names its question (for example "Last voice answer · Question 2").
5. **Given** the STAR tracker, **When** parts are detected, **Then** they light up as today (D-416, unchanged).

---

### User Story 4 - Grading does not fail on an over-long answer (Priority: P1)

When I end an interview and ask for feedback, a grade whose content goes past one of the report's limits (more gaps, outline points, quotes or next steps than the report shows, or a long summary) is still accepted. The app keeps the first items up to each limit. If the AI's answer still can't be used, the app tries once more by itself before showing a failure. When grading does fail, the failure message comes with the technical detail I can copy into a bug report.

**Why this priority**: A failed grade at the end of a mock interview wastes the session's main payoff (D-421).

**Independent Test**: With the fake provider, return a grade that has 6 gaps for a question and a 700-character summary. The report saves with 4 gaps and a shortened summary. Return an unusable answer once, then a valid one: the report saves without a failure. Return unusable answers twice: the failure shows with its detail.

**Acceptance Scenarios**:

1. **Given** a grade with more items than the report keeps, **When** grading checks it, **Then** the report keeps the first items up to each limit and saves.
2. **Given** a grade summary longer than 600 characters, **When** grading checks it, **Then** the summary is shortened to at most 600 characters at a word boundary, ending with "…".
3. **Given** the AI's first answer can't be used, **When** grading runs, **Then** it asks once more and, if that answer is good, saves the report without showing a failure.
4. **Given** both answers can't be used, **When** grading ends, **Then** the feedback screen shows the plain failure message, Try again, and a "Technical detail" disclosure with what went wrong (for example "No structured output; the model wrote: …").
5. **Given** the Claude CLI's result has no structured answer but its text is JSON (bare or inside a code fence), **When** the app reads it, **Then** it uses that JSON.

### Edge Cases

- A session file written before this feature has no time-to-start entries: it loads, the Delivery card leaves out the time-to-start line, and Trends ignores it.
- The page is reloaded in the middle of a turn: the time restarts from the reload, so that answer's time may be shorter than the real one. This is accepted and documented.
- A hands-free listening that hears nothing: no time is recorded from it. The time keeps running until the next attempt starts.
- A recording that is discarded or re-recorded: the time stops at the first press. Starting over does not reset it, because in a real interview you would already have started.
- A time the browser reports that is impossible (negative, or longer than the time since the interviewer's turn ended on the server) is limited to the range from 0 to the time since that turn ended.
- Design and coding rounds keep their layouts and do not measure time to start. Only the one-input rule applies to them.
- A typed answer sent with the typed box only (Typing mode) after a voice attempt was discarded: the time stops at the first start of any kind.
- A grade missing a rubric dimension or an answered question is still unusable (it can't be trimmed into shape). It counts toward the one automatic retry.

## Requirements *(mandatory)*

### Functional Requirements

**One input per answer mode (US1)**

- **FR-001**: The live answer area MUST show the microphone panel (and its review step) only in Push to talk and Hands free, and the typed "Your answer" box only in Typing. This applies to every live layout (behavioral, system design, coding).
- **FR-002**: Switching the answer mode MUST keep any typed draft. The draft is shown again when Typing is chosen and is never sent while hidden.
- **FR-003**: Microphone failure messages MUST point to the "Answer by" choice (for example "…, or choose Typing under Answer by.").

**Time to start answering (US2)**

- **FR-004**: For each answer on the live behavioral layout, the app MUST measure time to start. The time counts only while the session is running, not paused, the interviewer's turn has finished arriving, and the interviewer voice (when on) is not speaking. It runs until the first start of an answer: the first mic press in Push to talk, the first character typed in Typing, or, in Hands free, the first heard word of the first recording that heard anything (the listening start plus the word's offset in that recording).
- **FR-005**: The measured time MUST be sent with the answer, and the server MUST save it per answer in the session file as seconds with one decimal. The server limits it to the range from 0 to the session time since the interviewer's last turn ended, with paused time left out. Answers without a measurement have no entry.
- **FR-006**: The session view MUST include the saved time-to-start entries. Old files without them MUST load unchanged.
- **FR-007**: The live screen's Answer shape panel MUST show "Time to start, last answer: N s" for the last sent answer when it has one.
- **FR-008**: The Delivery card on the report and on the History session page MUST show "Average time to start N s · longest M s (Question K)" when the session has time-to-start entries. Sessions with only typed answers MUST show the card with that line (and without the voice-only lines).
- **FR-009**: The Trends tab MUST show a "Time to start" tile: the average over the window's timed answers (one decimal, in seconds) and its change against the previous 30 days, steady under 1 s. Without timed answers the tile is not shown. With timed answers but no voice answers, the tile shows on its own beside the hint about answering out loud.

**Answer shape panel (US3)**

- **FR-010**: The word count MUST cover the current question: the answers already sent for it plus the draft (Typing) or the transcript in review (voice). With no words it MUST read "No answer yet for this question". Otherwise it reads "Words for this question: N".
- **FR-011**: The Delivery block MUST be headed "This answer (not sent yet)" while a voice answer is in review, and "Last voice answer · Question N" (with ", follow-up" when it answered a follow-up) when it describes the last sent voice answer (typed answers have no delivery metrics).
- **FR-012**: The STAR tracker MUST keep its current behavior (D-416).

**Grading reliability (US4, D-421)**

- **FR-013**: The answer format the grader is asked for MUST NOT reject a grade only because it has more items than the report keeps or because its summary is long. The minimums stay. After parsing, the app MUST keep the first items up to each limit: summary 600 characters (cut at a word boundary with "…"), 4 evidence quotes per dimension, 4 strengths and 4 gaps per question, 8 highlights per question, 6 outline points per question, 4 next steps, 20 story points.
- **FR-014**: The grader's system prompt MUST state those limits.
- **FR-015**: The Claude provider MUST treat a result without a structured answer by reading the result text as JSON, either bare or inside one Markdown code fence. When that fails, the failure detail MUST say that no structured answer came and quote the start of what the model wrote (at most 200 characters).
- **FR-016**: Grading MUST retry once, automatically, when the first attempt fails as an unusable answer, whether the cause is the provider's parse, the schema check or the grade checks. Other failures (timeout, sign-in, usage limit, crash) MUST NOT be retried. The first failure's detail MUST be logged. While the retry runs, the grading progress MUST show a step "Asking again: the first answer couldn't be used".
- **FR-017**: A grading failure shown on the feedback screen MUST include its technical detail in a closed "Technical detail" disclosure under the plain message.

**Quality**

- **FR-018**: The changed screens MUST stay keyboard and screen-reader accessible and work at 360 px. Live regions keep their roles.

### Key Entities

- **Time-to-start entry**: one per timed answer in a session. Holds the answer's number (the nth "You" message, as delivery entries do) and the seconds from the delivered question to the start of the answer. Lives in the session file's front matter.
- **Time-to-start trend**: the window's average time to start, the previous window's average, and the direction of the change.
- **Grading failure**: the plain message, its kind, and now a technical detail.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In every answer mode, exactly one answer input is visible on the live screen.
- **SC-002**: After any sent answer, the Answer shape panel never shows a word count of 0 for a question that has an answer.
- **SC-003**: Every answer started on the live behavioral screen after the question was delivered has a time to start saved in its session file, within 0.5 s of the actual wait (measured on the client clock).
- **SC-004**: A grade whose only problem is exceeding the report's limits is saved on the first attempt in 100% of the test cases.
- **SC-005**: A single unusable AI answer during grading no longer shows a failure to the user.

## Assumptions

- "Timed sessions" means every live interview session on the behavioral layout. All of them run a clock (a countdown for minute-length sessions, elapsed time for question-count sessions). Design and coding rounds are left out because their "start" is drawing or coding, not speaking.
- The time is measured in the browser, which knows when the interviewer voice stops. The server only limits the value it receives.
- The time to start is a fact shown to you. It does not feed the grader or the hiring signal in this feature.
- The technical detail of a grading failure stays in memory with the failure (as the failure itself does today) and is not written to the library.
- A single automatic retry is acceptable alongside the cause analysis above (task brief for D-421). It is not a silent fallback: same provider, same model.
