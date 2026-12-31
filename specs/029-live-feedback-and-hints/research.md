# Research: Live feedback and coach hints

## R1. Who starts a note, and when

- **Decision**: the browser requests `POST /api/sessions/:id/answer-notes { answer }` for each interview answer once the session view contains it (after the turn's `done`), while the session is active. The server dedupes per answer.
- **Rationale**: keeps 006's turn protocol unchanged (D-348 spirit); the feedback module owns rubric choice and the grader and already depends on practice; a reload re-requests missing notes naturally.
- **Alternatives**: a server-side hook in `liveSession.prepare` (needs a callback from feedback into practice wired after construction; notes would need polling anyway); a `note` event in the turn stream (keeps the stream open for the grader).

## R2. Which job writes notes

- **Decision**: the Grader job (D-474), `promptId: grader/answer-note`, schema `{ score: 1-5, note: string }` (minimums only), text cut to 300 characters with `cutText`, one retry on `invalid_output` (026 pattern).
- **Rationale**: the note's score is on the same rubric and scale as the report; constitution V forbids per-call effort overrides, so latency follows the Grader setting, acceptable because nothing waits for it.

## R3. Hint request shape

- **Decision**: `POST /api/sessions/:id/coach-hints { auto?: boolean, draft?: string }` → `{ hint: CoachHint | null, session }`. `hint: null` only for an automatic request whose question already had its automatic hint. AI answer `{ hint: string, story: string }` where `story` is a listed story id or `""`.
- **Rationale**: an empty string keeps the JSON schema simple for both CLIs (no nullable unions); an unknown id is dropped (edge case).
- **Context sent**: type and level names, question title and text, the interviewer's latest turn for the question, the answers sent for it, the draft (cut to 4,000 characters), finished stories (id, title, competencies, result cut to 200 characters; at most 40, most recently rehearsed first). A rehearsal sends only its story.

## R4. Hint limits and refusals

- **Decision**: refused (409 `hint_refused`) when the session is not running, paused, in small talk, the interviewer is replying, or not waiting for an answer; 409 `no_more_hints` at 3 hints for the question; 409 `busy` while another hint request of the session runs; 422 `validation_failed` (field `feedback`) for `auto` without `hints` timing; 409 `not_design`-style refusal is not needed because design/coding sessions are refused as `hint_refused` ("Hints are for conversation interviews").
- **Rationale**: FR-015, FR-016; mirrors 021's `run_busy` / `no_more_hints`.

## R5. Where notes and hints are stored

- **Decision**: `session.md` front matter `answer_notes: [{ answer, question, score, text }]` and `coach_hints: [{ question, at_ms, text, story?: { slug, title }, auto }]`, both written only when non-empty; read back by `fileView`.
- **Rationale**: one readable file per session (constitution IV, D-346 precedent); the report reads them from the session view the feedback view already carries, so `feedback.md` is unchanged and old reports still show them.

## R6. Time to start and hints

- **Decision**: unchanged (D-476). The hint request does not touch the client's start clock or `startMs`.

## R7. Automatic hints

- **Decision**: the live screen requests `auto: true` when `setup.feedback === 'hints'`, the view's phase is `answer`, the current question number ≥ 1 and the latest interviewer turn for it is its `question` entry (not a follow-up), and the session has no automatic hint for that question; the server also refuses a second automatic hint for a question (returns `hint: null`).
