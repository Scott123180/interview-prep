# Research: Small talk (028)

## R1. Where the warm-up lives in the live session
- **Decision**: In 006's `createLiveSession`, before the opening question, as new steps (`small-talk-open`, `small-talk`, `small-talk-end`) in the same interviewer conversation.
- **Rationale**: The app already drives every turn with a step instruction and a leading marker (D-075); a warm-up is two more steps. One conversation keeps the greeting and the first question natural.
- **Alternatives**: A separate conversation for small talk (the interviewer would greet twice); a round on the round seam (rounds replace the whole question flow, the warm-up precedes it).

## R2. Transcript representation
- **Decision**: Entries with `question: 0`: interviewer kind `small-talk`, candidate kind `answer`. File section `## Small talk` before `## Question 1`.
- **Rationale**: Answer numbering everywhere (delivery, time to start, recordings, answer shape) counts "You" entries in order; including small-talk replies in that count stays consistent as long as the server never writes delivery or time-to-start entries for them. Main grading builds questions from `view.questions` and `question === n`, so question 0 never reaches it.
- **Alternatives**: A separate list (see plan Complexity Tracking).

## R3. Moving on
- **Decision**: After reply 1, step `small-talk` lets the interviewer chat once more (`[[SMALL_TALK]]`) or move on (`[[NEXT]]` + question 1); a reply without `[[NEXT]]` counts as small talk. After reply 2, step `small-talk-end` always moves on, and the reply is the first question whatever its marker.
- **Rationale**: Bounded (SC-001), and a missing marker errs on the safe side (the candidate's next reply is never mistaken for an answer to question 1 unless the app forced the move).

## R4. Persona shaping
- **Decision**: Optional persona front matter `small_talk:` (one line); built-in personas get one; the system prompt's small-talk block uses it, else "in the manner described above".
- **Rationale**: Personas are data files (setup note 5); research personas keep working.

## R5. Rating
- **Decision**: A second `forJob('grader').complete` call (`promptId: grader/small-talk`) with `SmallTalkGradeSchema`, run with `Promise.all` beside the main grade; one retry on `invalid_output` (as D-442); any failure is stored as `{ failure }` in the report.
- **Rationale**: Isolation of the main grade (SC-002), no added wait, a failed rating never costs the main report (FR-018).
- **Alternatives**: Extending `GradeSchema` (couples the two); the `coach` job (grading belongs to the grader setting the user chose).

## R6. Rubric file
- **Decision**: `content/rubrics/small-talk.yaml`, categories `[behavioral, people-management, open-ended]` (valid taxonomy references), no level expectations; `chooseRubric` skips id `small-talk`.
- **Rationale**: "Each type has its own rubric, stored as data" (feedback note 2); overridable from the library by id like any rubric.

## R7. Measures
- **Decision**: No delivery entry, time-to-start entry or audio for small-talk replies; `isInterviewAnswer` for role timeline, story rehearsal, history `answered`.
- **Rationale**: D-465.

## R8. Loops
- **Decision**: `small_talk` on the loop file; round 1's setup gets `smallTalk: true`; `practice.check` refuses it when round 1 is design or coding (named as round 1).
- **Rationale**: D-466; reuses the existing up-front check.
