# Feature Specification: Small talk

**Feature Branch**: `028-small-talk`

**Created**: 2026-12-30

**Status**: Draft

**Input**: Roadmap feature 028 (M9 Polish): "Optional small-talk warm-up at the start of a mock interview, as in real interviews, with its own rating in the report". Screens: `setup`, `live-behavioral`, `feedback`.

## Source of the requirements

Your feedback after M8, logged in `docs/decisions.md` (source "M9 input"):

- **D-422**: "before an interview, there's sometimes small talk. I wonder if we could add that and a rating for small talk."

Wireframes: `setup` (the Practice form; note 5: "Interviewer persona and pushback level. Personas are data files."), `live-behavioral` (note 1: the header shows type, persona, question count and countdown; notes 3-4: push to talk, hands free and review before send; note 5: the answer shape tracker), `feedback` (note 2: "Each type has its own rubric, stored as data"). None of them shows small talk; this feature adds it without changing the existing parts.

Patterns this feature keeps:

- **006 / D-075**: the app runs the interview plan and tells the interviewer what it may do next; the interviewer only asks the questions the app gives it.
- **016 / 026**: one answer input for the chosen mode (typing, push to talk, hands free); voice answers are reviewed before sending; delivery and time to start are measured per answer.
- **007**: one grade per session against one rubric, with the hiring signal, rubric scores, per-question review and next steps.

## Clarifications

### Session 2026-12-30

- Q: Which interview kinds can open with small talk? → A: Behavioral, people management and open-ended interviews (the conversation rounds on the live behavioral layout). System design and coding rounds do not, because their phase clocks and screens start with the problem at once; the setup shows the choice disabled with the reason (FR-001, FR-003).
- Q: Is "Start with small talk" ticked by default? → A: No, it starts unticked; small talk "sometimes" happens and drills should stay quick (FR-001).
- Q: Do small-talk replies count toward delivery metrics, time to start, kept audio and Trends? → A: No; those measure interview answers only, so sessions with and without small talk stay comparable. The small talk is judged by its own rating instead (FR-010).
- Q: How does small talk fit a full loop? → A: It opens the first round only, when that round is a behavioral, people management or open-ended round; later rounds never open with it (FR-002).
- Q: How is the small-talk rating produced and what if it fails? → A: As a separate grading request with the report's Grader setting, against its own rubric file, run alongside the main grade; the main grade never sees the small talk, and a failed rating leaves the main report intact with the reason shown (FR-014, FR-015, FR-018).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start an interview with small talk (Priority: P1)

In the practice setup I tick "Start with small talk" and start a behavioral interview. The interviewer greets me and makes small talk in its own manner (a warm recruiter chats, a bar raiser keeps it brief). I reply once or twice, by voice or typing as I chose, and the interviewer moves on naturally to the first question. The rest of the interview runs exactly as before.

**Why this priority**: This is the request: real interviews often open with small talk, and practicing it makes the mock more realistic.

**Independent Test**: Start a 1-question behavioral session with small talk on; the first interviewer turn is a greeting with a light remark or question and no interview question; after one or two replies the interviewer asks question 1; the header reads "Small talk" until then and "Question 1 of 1" after.

**Acceptance Scenarios**:

1. **Given** the setup for a behavioral, people management or open-ended interview, **When** I look at the form, **Then** a "Start with small talk" checkbox is shown, unticked, with a one-line hint saying it is a short warm-up chat rated separately.
2. **Given** small talk is ticked, **When** the interview starts, **Then** the interviewer greets me and opens with a light, friendly remark or question in its persona's manner, and asks no interview question.
3. **Given** the interviewer has opened the small talk, **When** I reply, **Then** the interviewer either chats once more or moves on; after my second reply it always moves on, with a short transition and question 1.
4. **Given** I say in the small talk that I am ready to start, **When** the interviewer replies, **Then** it may move on to question 1 at once.
5. **Given** the small talk is running, **When** I look at the header, **Then** it shows "Small talk" where it otherwise shows "Question N of M", and the clock runs as usual.
6. **Given** small talk is not ticked, **When** the interview starts, **Then** the interviewer greets me and asks question 1 as before.
7. **Given** a session with small talk, **When** it runs, **Then** the planned question count and the question-count or minute length are the same as without small talk.

---

### User Story 2 - See a rating for my small talk (Priority: P1)

After the interview, the report shows a short "Small talk" section: an overall rating, a score for each small-talk dimension, one or two sentences about how it went and one tip. The main hiring signal and rubric scores are graded only on the interview questions, exactly as before.

**Why this priority**: The request asks for "a rating for small talk"; it is the payoff of practicing it.

**Independent Test**: Grade a session that had small talk; the report shows the Small talk section with its rating, dimension scores, summary and tip; the rubric scores and per-question reviews cover only the interview questions.

**Acceptance Scenarios**:

1. **Given** a graded session with small talk, **When** I open the report, **Then** a "Small talk" section shows an overall rating out of 5, a 1-5 score for each small-talk dimension, a short summary and one tip, marked as AI-inferred.
2. **Given** a session with small talk, **When** it is graded, **Then** the hiring signal, the rubric scores, the per-question reviews and the next steps are judged on the interview questions only; nothing said in the small talk is quoted as evidence there.
3. **Given** a session without small talk, **When** I open its report, **Then** no Small talk section is shown.
4. **Given** the small-talk rating could not be produced but the main grade could, **When** I open the report, **Then** the main report is shown and the Small talk section says it could not be rated, with the reason; "Grade again" rates both again.
5. **Given** the small-talk dimensions, **When** I want to change them, **Then** they live in a rubric file I can override in my library like any other rubric.

---

### User Story 3 - Small talk in my session record (Priority: P2)

The small talk is saved with the session and shown in History's transcript as its own "Small talk" section before question 1. It does not change my delivery numbers, time to start or Trends.

**Why this priority**: The record must be complete and readable, and the measures I track must stay comparable across sessions with and without small talk.

**Independent Test**: Open a session with small talk in History; a "Small talk" section comes before Q1; the session file holds it as a readable section; delivery and time to start list only the interview answers.

**Acceptance Scenarios**:

1. **Given** a session with small talk, **When** I open it in History, **Then** the transcript shows a "Small talk" section with the interviewer's and my lines before "Q1".
2. **Given** I answered the small talk by voice, **When** the session is saved, **Then** no delivery metrics, time to start or kept audio are recorded for the small-talk replies, and the Trends tiles are unaffected by them.
3. **Given** the small talk is running, **When** I look at the side panel, **Then** a small "Small talk" card explains that this is a warm-up rated separately, in place of the answer shape tracker, which returns with question 1.

---

### User Story 4 - Small talk in a full loop (Priority: P3)

When I plan a full loop, I can tick small talk; it opens the first round only, as long as that round is a behavioral, people management or open-ended round.

**Why this priority**: Loops chain several sessions; a warm-up before every round would be tedious, but the first one should feel like a real start.

**Independent Test**: Plan a loop whose first included round is behavioral with small talk ticked; round 1 opens with small talk and round 2 does not.

**Acceptance Scenarios**:

1. **Given** the full loop form, **When** the first included round is a behavioral, people management or open-ended round, **Then** a "Start round 1 with small talk" checkbox is enabled.
2. **Given** the first included round is a system design or coding round, **When** I look at the checkbox, **Then** it is disabled with a hint saying small talk is offered before behavioral, people management and open-ended rounds.
3. **Given** a loop started with small talk, **When** round 2 starts, **Then** it opens without small talk.

---

### Edge Cases

- **System design and coding rounds**: the checkbox is shown disabled with the hint "Small talk is offered before behavioral, people management and open-ended interviews." The app refuses a request that asks for small talk with those types, naming the field.
- **Ending during the small talk**: the session ends early as today; with no interview question answered there is nothing to grade ("Nothing to grade: no question was answered in this session."), and the small talk is kept in the transcript.
- **Interviewer reply fails during the small talk**: "Try again" works as for any turn; the restarted conversation gets the small talk so far.
- **The interviewer moves on without the expected marker**: during the first small-talk exchange a reply that does not say it moves on counts as more small talk; after the second reply the app always moves on, so the small talk never exceeds two of my replies.
- **Time limit**: the clock runs during the small talk; the time-up rule applies from question 1 on, so question 1 is always asked.
- **A persona without a small-talk style** (for example one built from research): the interviewer makes small talk from its persona description.
- **Pause** works during the small talk as at any other time.
- **Story rehearsals** start from the story bank without the setup form and never include small talk.
- **Practice again** from a report keeps the small talk choice of the earlier setup.
- **An older session file** without small talk reads and grades as before.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The practice setup MUST offer a "Start with small talk" checkbox, unticked by default, for behavioral, people management and open-ended interviews; for system design and coding it MUST be shown disabled with the reason.
- **FR-002**: For a full loop the checkbox MUST read "Start round 1 with small talk", MUST apply to the first round only, and MUST be disabled with the reason when the first included round is a system design or coding round.
- **FR-003**: The app MUST refuse to start a session or loop that asks for small talk on a system design or coding round, naming the field.
- **FR-004**: With small talk on, the interviewer's first turn MUST be a greeting and one light remark or question, with no interview question.
- **FR-005**: After each small-talk reply the app MUST tell the interviewer what it may do next: after the first reply, chat once more or move on; after the second, move on. Moving on MUST be a short transition followed by question 1, without a second greeting.
- **FR-006**: The small talk MUST be shaped by the interviewer persona: each built-in persona MUST carry a small-talk style, and a persona without one MUST fall back to its description.
- **FR-007**: The small talk MUST NOT change the planned question count, the session length or the follow-up limits.
- **FR-008**: During the small talk the live header MUST read "Small talk" in place of "Question N of M"; the clock MUST run.
- **FR-009**: Small-talk replies MUST use the session's answer modes (typing, push to talk with review, hands free) as any answer does.
- **FR-010**: Small-talk replies MUST NOT be recorded in delivery metrics, time to start or kept audio, and MUST NOT count as an answered interview question anywhere (role timeline, plan progress, loop gradability, history "answered").
- **FR-011**: During the small talk the side panel MUST show a "Small talk" card in place of the answer shape tracker.
- **FR-012**: The session file MUST hold the small talk as a readable "Small talk" section before question 1, and MUST record that the session had small talk; older files MUST read unchanged.
- **FR-013**: History's transcript MUST show the small talk as its own section before Q1.
- **FR-014**: Grading MUST judge the main report (signal, rubric scores, per-question reviews, quotes, next steps) on the interview questions only, as before.
- **FR-015**: A session with at least one small-talk reply and at least one answered interview question MUST also get a small-talk rating against a small-talk rubric stored as a rubric file: a 1-5 score with a short comment per dimension, an overall rating (the mean of the dimension scores, one decimal), a summary of at most two sentences and one tip.
- **FR-016**: The small-talk rubric MUST never be chosen as a session's main rubric.
- **FR-017**: The report MUST show a "Small talk" section when the session had small talk: the rating, the dimension scores, the summary and the tip, marked AI-inferred; or, when the rating failed, that it could not be rated and why. Grading the session again MUST rate the small talk again.
- **FR-018**: A failed small-talk rating MUST NOT fail the main report.
- **FR-019**: The small-talk rating MUST NOT feed readiness, Trends or the loop debrief.
- **FR-020**: The live screen, the setup control and the report section MUST be keyboard and screen-reader accessible and work at 360 px width.

### Key Entities

- **Small talk choice**: part of the practice setup and of a loop plan; whether the session (or the loop's first round) opens with small talk.
- **Small-talk exchange**: the interviewer's warm-up lines and the candidate's replies before question 1, saved with the session transcript.
- **Small-talk rubric**: a rubric file naming the small-talk dimensions (for example warmth and rapport, engagement, brevity, composure), each with what good small talk shows.
- **Small-talk rating**: part of the feedback report: per-dimension scores and comments, the overall rating, a summary and a tip; or the reason it could not be produced.
- **Persona small-talk style**: an optional line in an interviewer persona file describing how that interviewer makes small talk.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With small talk on, question 1 is asked after at most two small-talk replies in 100% of sessions.
- **SC-002**: A session's main rubric scores and question count are the same data whether or not it had small talk (no small-talk text reaches the main grade).
- **SC-003**: Every graded session with small talk shows a Small talk section (a rating or the reason it failed) in its report.
- **SC-004**: Delivery, time to start and Trends figures of a session with small talk count only its interview answers.
- **SC-005**: Turning small talk on adds no extra step besides one checkbox to starting an interview.

## Assumptions

- The default is off: small talk "sometimes" happens, and drills should stay quick.
- At most two small-talk replies keep the warm-up to a minute or two, like a real opening.
- The small-talk rating is graded with the same Grader setting as the report (provider, model, effort in Settings), as a separate request alongside the main grade, so it adds little waiting.
- The small talk and the rating go to the same AI providers as the rest of the interview and grading; the privacy hint is unchanged.
- "Listen to feedback" and the coach's debrief keep using the main report only.
- System design and coding rounds are left out because their phase clocks and layouts start with the problem; small talk for them can be a later polish item.
