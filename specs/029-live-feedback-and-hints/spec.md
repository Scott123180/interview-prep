# Feature Specification: Live feedback and coach hints

**Feature Branch**: `029-live-feedback-and-hints`

**Created**: 2026-12-30

**Status**: Draft

**Input**: Roadmap feature 029 (M9 Polish): "The two feedback timings shown as unavailable today: 'After each answer' (a short graded note after each answer) and 'Live coach hints' (the wireframe's coach panel during an answer, suggesting a story from the story bank and nudging; 'Ask the coach for a hint' on request; hints used are noted in the report)". Screens: `setup`, `live-behavioral`, `feedback`.

## Source of the requirements

Your feedback after M8, logged in `docs/decisions.md` (source "M9 input"):

- **D-430**: add the earlier proposed items, including the "After each answer" and "Live coach hints" feedback timings. Today Practice setup shows both disabled ("Coming in a later feature", "Coming later") and the app refuses "After each answer".

Earlier deferrals this feature closes: D-084 (the live screen left out the coach panel and hint button), D-092 ("After each answer" needs a grader call between turns and an inline panel), D-224 (the live-session hint button stayed deferred).

Wireframes:

- `setup`: the Feedback chips "After each answer", "At the end" (selected) and "Live coach hints".
- `live-behavioral` note 6: "Coach panel (only if feedback timing = live hints, or on request): suggests a story from the story bank and nudges during the answer. Hints used are noted in the report." The panel shows a coach tip ("Pick a story with a clear outcome. Your story bank suggests: 'On-call engineer turnaround'."), the button "Ask the coach for a hint" and the line "Hints are noted in the feedback report."
- `feedback` note 4: the per-question review (transcript, coach comment, score).

Patterns this feature keeps:

- **021 / D-344**: a coding hint beyond the prepared ones is one structured request to the Coach job, shown in the hints panel and never in the interviewer's transcript; a failed request says so.
- **007 / 026**: grading uses the Grader job against the session's rubric; the answer format has minimums only and limits are applied by the app; an unusable answer is asked for once more.
- **028**: small-talk replies are not interview answers and are never measured or graded as such.
- **026**: one answer input per mode, time to start, and the Answer shape and Delivery labels.

## Clarifications

### Session 2026-12-30

- Q: Do coach hints lower the interview's scores, as coding hints do (D-347)? → A: No. Hints are listed in the report (a count, and per question with time, story and text) but the grader is not told about them and no score is capped; the behavioral rubrics have no independence dimension and the wireframe asks only that hints be noted (FR-021, FR-022).
- Q: Which AI job writes the note after each answer, the Grader or the Coach? → A: The Grader job, against the session's rubric, so a note's score means the same as the report's per-question score; the note runs in the background, so a slow grader setting only delays the note, never the interview (FR-007, FR-008).
- Q: Which interviews offer each timing, and can a full-loop round ask for a hint? → A: "After each answer" and "Live coach hints" are offered for behavioral, people management and open-ended interviews only; system design, coding and full loops keep "At the end". The hint on request is offered in every conversation interview, loop rounds included, because it is the person's own choice and is noted in the report (FR-001 to FR-003, FR-012).
- Q: Does asking for a hint pause the time-to-start clock? → A: No. Reading a hint or a note is part of the time it took to start, as in 026; time to start stays comparable with sessions without help, and the report already says which questions had hints (FR-020).
- Q: When does "Live coach hints" offer a hint by itself? → A: Once per question, when the interviewer asks it (not for follow-ups or small talk); the automatic hint counts toward the 3 hints per question and is not asked again after a reload (FR-016, FR-019).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get a short graded note after each answer (Priority: P1)

In Practice setup I pick a behavioral interview and choose Feedback "After each answer". During the interview, each time I send an answer, a note appears in an "Answer notes" panel beside the conversation a little later: a score out of 5 and one or two sentences on what worked and the one thing to change. The interviewer carries on with the next question without waiting for the note. At the end I still get the full report, and the notes appear again in each question's review.

**Why this priority**: it is the drill the coach recommends in the wireframe ("3 behavioral questions, feedback after each") and the most direct way to improve answer by answer.

**Independent Test**: start a one-question behavioral mock with "After each answer", answer the question, see the note for that answer in the panel while the follow-up is asked; end the interview and see the note in the question's review.

**Acceptance Scenarios**:

1. **Given** the Practice form for a behavioral, people management or open-ended interview, **When** I open the Feedback choice, **Then** "At the end", "After each answer" and "Live coach hints" can all be chosen, "At the end" is selected by default.
2. **Given** a session with "After each answer", **When** I send an answer to a question, **Then** the Answer notes panel shows "Grading answer N…" for it and then its note: "Question N", the score out of 5 and the note text, newest first.
3. **Given** a note is being graded, **When** the interviewer's next question arrives, **Then** I can answer it at once; the note appears whenever it is ready.
4. **Given** a note request fails, **When** the panel shows it, **Then** it says why and offers Try again for that answer; nothing is saved for it until a retry succeeds.
5. **Given** a session with small talk, **When** I reply to the small talk, **Then** no note is requested for that reply.
6. **Given** my answer ends the interview (the interviewer closes), **When** the interview completes, **Then** no note is requested for that answer; the report covers it.
7. **Given** a finished session with notes, **When** I open its report, **Then** each question's review lists "Notes during the interview" with each note's score and text, and the report's scores are graded as before (the notes do not change them).

---

### User Story 2 - Ask the coach for a hint during an answer (Priority: P1)

In any behavioral, people management or open-ended interview, the side column has a Coach panel with "Ask the coach for a hint". When I am stuck on a question I press it; the coach suggests a story from my story bank that fits the question (when one does) and gives a short nudge based on what I have said so far and what I have typed. The hint shows in the Coach panel, not in the conversation, and the panel says hints are noted in the report.

**Why this priority**: the wireframe's coach panel is the other half of this feature and the hint on request is available in every conversation interview, whatever the feedback timing.

**Independent Test**: start a behavioral mock with "At the end", press "Ask the coach for a hint" on the first question, see the hint with the suggested story in the Coach panel; end the interview and see the hint noted in the report.

**Acceptance Scenarios**:

1. **Given** a live behavioral, people management or open-ended interview waiting for my answer to a question, **When** I press "Ask the coach for a hint", **Then** the button shows that a hint is on its way, and the hint appears in the Coach panel with the question number, the suggested story's title when there is one ("Your story bank suggests: <title>") and the nudge.
2. **Given** I have already sent part of my answer or typed a draft, **When** I ask for a hint, **Then** the coach's nudge takes what I said and typed into account (for example, it points at the missing result).
3. **Given** my story bank is empty or no story fits, **When** I ask for a hint, **Then** the hint has a nudge and no story suggestion.
4. **Given** the hint request fails, **When** the panel shows it, **Then** it says why, nothing is recorded as a hint used, and I can ask again.
5. **Given** the session is in small talk, paused, the interviewer is replying, or the interview has ended, **When** I look at the Coach panel, **Then** the button is disabled with the reason, and the app refuses a hint request made anyway.
6. **Given** I have had 3 hints for the current question, **When** I look at the Coach panel, **Then** the button says no more hints are available for this question; it is available again for the next question.
7. **Given** a finished session where I used hints, **When** I open its report, **Then** it shows how many coach hints I used, and each question's review lists the hints used for it (time, suggested story, text); the scores are graded as before.

---

### User Story 3 - Practice with live coach hints (Priority: P2)

In Practice setup I choose Feedback "Live coach hints". During the interview, each time the interviewer asks a new question, the Coach panel offers a hint by itself: a story from my story bank that fits and a nudge on how to approach it. I can still ask for more hints on request, up to the limit.

**Why this priority**: it builds on the hint on request (Story 2) and is a gentler practice mode for new stories; it is useful but not needed for the rest of the feature.

**Independent Test**: start a behavioral mock with "Live coach hints"; when question 1 appears, see a hint arrive in the Coach panel without pressing anything.

**Acceptance Scenarios**:

1. **Given** a session with "Live coach hints", **When** the interviewer asks a new question, **Then** the Coach panel requests a hint by itself and shows it when ready, marked as offered automatically.
2. **Given** the automatic hint for a question was already given, **When** I reload the page, **Then** no second automatic hint is requested for that question.
3. **Given** a session with "Live coach hints", **When** the interviewer asks a follow-up or the small talk runs, **Then** no automatic hint is requested.
4. **Given** a session with "Live coach hints", **When** I look at the Coach panel, **Then** it also offers "Ask the coach for a hint"; the automatic hint counts toward the 3 hints per question.

---

### User Story 4 - See which interview kinds offer which timing (Priority: P3)

When I set up a system design round, a coding round or a full loop, the Feedback choice keeps "At the end" and shows the other two disabled with a short reason, so I know why.

**Why this priority**: it makes the limits visible but adds no new practice.

**Independent Test**: choose System design in the Practice form and read the reasons beside the disabled Feedback choices.

**Acceptance Scenarios**:

1. **Given** the Practice form with System design or Coding chosen, **When** I look at Feedback, **Then** "After each answer" and "Live coach hints" are disabled with a reason (coding rounds have their own hint ladder; design rounds are graded at the end).
2. **Given** the Practice form with Full loop chosen, **When** I look at Feedback, **Then** only "At the end" can be chosen, with the reason that a loop is graded at the end like a real interview day.
3. **Given** I had chosen "After each answer" for a behavioral interview, **When** I switch to System design, Coding or Full loop, **Then** Feedback goes back to "At the end".
4. **Given** a request to start a system design, coding or loop session with another timing, **When** the app receives it, **Then** it refuses it and names the Feedback field.

### Edge Cases

- The interview is paused while a note is being graded: the note still arrives and is saved; grading a note never pauses or resumes the session.
- The interview ends (End interview, or the time runs out and the interviewer closes) while a note is being graded: the note is still saved to the session if it finishes; the live screen moves on to the ending as usual.
- The app restarts mid-session: notes and hints already saved stay in the session file; notes or hints still being prepared are lost and can be asked for again only if the session were still running (it is not, after a restart).
- Two hint requests at once (double click, two tabs): only one runs; the other is refused with "A hint is on its way".
- The same note requested twice (reload while grading): the second request waits for the first and returns the same note; a saved note is returned without a new request.
- A story suggested by the coach is not in the story bank (or was deleted): the suggestion is dropped and the nudge is still shown; the report shows the story title saved with the hint.
- The coach's nudge or the note is longer than the limit: it is cut at a word boundary with an ellipsis, never refused.
- A story rehearsal session (019): the rehearsed story is the one the coach suggests.
- The note's grader is set to a slow model or high effort: notes take longer, but the interview never waits for them.
- A voice answer in review (not sent): a hint uses only the typed draft and the answers already sent; the transcript in review is used too when it is shown.
- Old sessions without notes or hints read back unchanged.

## Requirements *(mandatory)*

### Functional Requirements

**Practice setup**

- **FR-001**: The Practice form's Feedback choice MUST offer "At the end" (default), "After each answer" and "Live coach hints" for behavioral, people management and open-ended interviews.
- **FR-002**: For system design rounds, coding rounds and full loops, the Feedback choice MUST keep "At the end" only, showing the other two disabled with a short reason; switching to one of these kinds MUST set Feedback back to "At the end".
- **FR-003**: The app MUST refuse to start a session (or a loop) with a timing its kind does not offer, naming the Feedback field.
- **FR-004**: The setup's privacy line MUST say what leaves the machine for the chosen timing: notes send the question and your answers to the provider set for the Grader job; hints send the question, your answers so far, your draft and your story bank's titles, competencies and results to the provider set for the Coach job.

**Notes after each answer**

- **FR-005**: In a session with "After each answer", the live screen MUST request a note for each interview answer once it is sent, except small-talk replies and an answer after which the interview has ended.
- **FR-006**: A note MUST hold the answer number, its question number, a score from 1 to 5 against the session's rubric and a short text (at most 300 characters; longer text is cut at a word boundary).
- **FR-007**: A note MUST come from the Grader job with the session's rubric, level and the question's transcript up to and including that answer; an unusable answer MUST be asked for once more before failing.
- **FR-008**: Requesting a note MUST NOT block, delay or change the interview: the next interviewer turn, pause, end and the clock are unaffected.
- **FR-009**: The live screen MUST show an "Answer notes" panel in the side column for "After each answer" sessions: newest first, each with "Question N", the score and the text, a waiting line "Grading answer N…" while it is prepared, and a failure with its reason and Try again.
- **FR-010**: A saved note MUST be stored in the session file and returned with the session; asking again for a saved note MUST return it without a new grader request, and concurrent requests for the same answer MUST share one grader request.
- **FR-011**: The app MUST refuse a note for a session without "After each answer", for an answer that does not exist, for a small-talk reply, and for a session that is no longer running.

**Coach hints**

- **FR-012**: Every live behavioral, people management or open-ended interview MUST show a Coach panel in the side column with "Ask the coach for a hint" and the line "Hints are noted in the feedback report."
- **FR-013**: A hint MUST be one request to the Coach job with the interview type and level, the current question, the interviewer's latest words, the answers already sent for this question, the typed draft or the transcript in review when there is one, and the user's finished stories (title, competencies, result); for a story rehearsal, the rehearsed story.
- **FR-014**: A hint MUST hold the question number, the session time it was given, a nudge (at most 600 characters, cut at a word boundary), the suggested story (its id and title) when the coach named one that is in the story bank, and whether it was offered automatically.
- **FR-015**: The app MUST accept a hint request only while the session is running, not paused, not in small talk and waiting for the candidate's answer to a question; otherwise it MUST refuse it with the reason, and the Coach panel MUST show the button disabled with that reason.
- **FR-016**: At most 3 hints MUST be given per question (automatic ones included), and only one hint request MUST run at a time per session.
- **FR-017**: A hint MUST be shown in the Coach panel only, never in the interviewer's transcript or the interviewer's conversation, and MUST be saved in the session file.
- **FR-018**: A failed hint request MUST show its reason in the Coach panel, record nothing and leave the button available.
- **FR-019**: In a session with "Live coach hints", the live screen MUST request a hint automatically when the interviewer asks a new question (not a follow-up, not small talk), at most once per question even across reloads.
- **FR-020**: Asking for or receiving a hint MUST NOT pause or reset the time-to-start clock.

**Report**

- **FR-021**: The feedback report MUST show the number of coach hints used in the session (when any), and each question's review MUST list the hints used for it (time, suggested story, text) and the notes given during the interview (score, text).
- **FR-022**: Notes and hints MUST NOT change the end-of-session grade: the grader request is the same as without them.

**General**

- **FR-023**: Small talk (028), the one input per answer mode, time to start, delivery measures and the Answer shape labels (026) MUST work as before in sessions with notes or hints.
- **FR-024**: The Coach and Answer notes panels MUST be keyboard and screen-reader accessible (new notes and hints announced politely) and work at 360 px width.

### Key Entities

- **Feedback timing**: a session's choice of At the end, After each answer, or Live coach hints; saved with the session.
- **Answer note**: a short graded note on one interview answer: answer number, question number, score 1-5, text.
- **Coach hint**: a hint given during a question: question number, session time, nudge text, optional suggested story (id and title), and whether it was automatic.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a one-question "After each answer" mock with the fake AI, the note for the first answer appears on the live screen without any extra action, and the interviewer's next turn is not delayed by it.
- **SC-002**: A hint on request appears in the Coach panel within one press, shows the suggested story's title when the story bank has a fitting story, and never appears in the conversation.
- **SC-003**: 100% of hints and notes given in a session are listed in its report, under the question they belong to.
- **SC-004**: The report's scores for a session are identical with and without notes and hints given (same grader request).
- **SC-005**: System design, coding and loop setups cannot start with After each answer or Live coach hints; each disabled choice shows its reason.

## Assumptions

- The Grader job (for notes) and the Coach job (for hints) are the existing jobs in AI settings; no new job is added.
- Notes are graded against the same rubric the report uses for the session.
- The story bank's finished stories (not drafts) are offered to the coach; story bodies other than the title, competencies and result are not sent.
- The time to start keeps its 026 meaning in these sessions: reading a note or a hint is part of the time to start.
- Real-time nudges while speaking are out of scope: speech is transcribed after recording.
- System design and coding rounds keep their own help (021's hint ladder) and get neither timing.
