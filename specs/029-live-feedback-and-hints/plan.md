# Implementation Plan: Live feedback and coach hints

**Branch**: `029-live-feedback-and-hints` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

The Practice setup's two disabled Feedback timings become real for conversation interviews (behavioral, people management, open-ended). `FEEDBACK_TIMINGS` gains `hints`; the server accepts `after-each` and `hints` only for those types (and never for loops). Two new background calls sit beside 006's turn protocol, never inside it:

- **Answer notes** (`after-each`): the live screen asks `POST /api/sessions/:id/answer-notes { answer }` for each interview answer once the turn that recorded it is done. The feedback module grades it with one `grader/answer-note` request (Grader job, the session's rubric via `gradingContext`, minimums-only answer format, text cut in code, one retry on `invalid_output`) and saves it through a new practice method into `session.md` (`answer_notes`). Concurrent requests share one promise; a saved note is returned as is.
- **Coach hints** (every conversation interview on request; automatic per question with `hints`): `POST /api/sessions/:id/coach-hints { auto?, draft? }`. The practice module checks the live session's state (running, not paused, not in small talk, waiting for an answer, ≤ 3 per question, one at a time, one automatic per question), sends one `coach/live-hint` request (Coach job) with the question, the interviewer's latest words, the answers so far, the draft and the finished stories, keeps the story only when it names a listed story, and saves the hint (`coach_hints`).

The live behavioral side column gains a Coach panel (always) and an Answer notes panel (`after-each`). The report's per-question review lists notes and hints from the session view (the feedback view already carries it), and the report shows a hint count. The grader's request is unchanged (D-473).

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19, Node 22

**Primary Dependencies**: existing only (Hono, zod, React Router, the AI runtime, the prompt loader)

**Storage**: `session.md` front matter gains optional `answer_notes` and `coach_hints` (written only when non-empty); new prompt files `prompts/grader/answer-note-system.md`, `prompts/grader/answer-note.md`, `prompts/coach/live-hint.md`. No change to `feedback.md`.

**Testing**: Vitest (shared schemas; server services and routes in-process with the fake provider; web components with Testing Library); one headless Playwright journey in `e2e/practice.spec.ts`; two gate screenshot entries

**Target Platform**: local web app

**Project Type**: web application (`apps/web`, `apps/server`, `packages/shared`)

**Performance Goals**: the interview never waits on a note or a hint (both are separate requests); the fake-provider journey stays a few seconds

**Constraints**: old session files read unchanged; small talk, one input per mode, time to start and delivery labels unchanged (FR-023); 360 px; constitution V (no new job, no fallback, schemas validated)

**Scale/Scope**: practice and feedback server modules, shared schemas, setup form, live behavioral layout, feedback per-question review

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Spec-first | Spec, clarifications (D-473 to D-477) and this plan precede code |
| II. TDD | Tests first per task; `npm run test:changed`; full suite before done |
| III. Headless E2E | One journey (after-each note + hint on request + report listing); fake provider; screenshots headless |
| IV. Files are truth | Notes and hints are YAML front matter in `session.md`; prompts are files |
| V. AI behind interfaces | Notes through `forJob('grader').complete`, hints through `forJob('coach').complete`, both with zod schemas; no new job, no fallback; the setup and the Coach panel say what leaves the machine |
| VI. Suggestions | Notes and hints are labelled as AI (coach/grader) and shown with their question; nothing is changed silently |
| VII. Accessible UI | Labelled regions, polite live announcements, disabled-with-reason buttons, 360 px |
| VIII. Modular code | Hints live in `practice/` (owns the live session, has the coach job and stories); notes live in `feedback/` (owns rubric choice and the grader) and save through practice's public service; no internals imported across modules |
| IX. Review | analyze, code review, converge |

Result: PASS. Re-check after design: PASS.

## Design

### Shared (`packages/shared`)

- `practiceApi.ts`: `FEEDBACK_TIMINGS = ['end', 'after-each', 'hints']`; `allowsLiveFeedback(type)` (= the small-talk conversation types), `liveFeedbackUnavailable(type)` reason text; `SessionView.answerNotes?`, `SessionView.coachHints?`.
- `liveFeedback.ts` (new): `AnswerNoteSchema`, `CoachHintSchema`, file shapes (`AnswerNoteFileSchema`, `CoachHintFileSchema`), AI answer shapes (`AnswerNoteGradeSchema`, `CoachHintAnswerSchema`), requests and responses (`AnswerNoteRequestSchema`, `AnswerNoteResponseSchema`, `CoachHintRequestSchema`, `CoachHintResponseSchema`), limits (`ANSWER_NOTE_MAX = 300`, `HINT_TEXT_MAX = 600`, `MAX_HINTS_PER_QUESTION = 3`), `answerNumberOf`/`hintsFor` helpers. See data-model.md.
- `sessionFile.ts`: front matter `answer_notes`, `coach_hints` (default `[]`).
- `api.ts`: error codes `hint_refused`, `note_refused`.

### Server

- `practice/errors.ts`: `Status` adds 502.
- `practice/liveSession.ts`: holds `notes` and `hints`; front matter writes them when non-empty; view returns them. New: `hintContext()` (refusals for FR-015 and the per-question cap; returns question number, title, text, the question's entries, elapsed), `addHint(hint)`, `addNote(note)` (replaces a note for the same answer; saves even after the session ended while it is in memory).
- `practice/coachHints.ts` (new): `createCoachHints({ coach, prompts, stories })` → `give(context, request)`: builds the `coach/live-hint` prompt (question, latest interviewer words, answers so far, draft, stories), calls the coach with `CoachHintAnswerSchema`, cuts the text, resolves the story against the listed ones.
- `practice/service.ts`: `resolveSetup` refuses `after-each`/`hints` outside conversation types (field `feedback`); new `coachHint(id, request)` (one running per session; automatic dedupe per question; AI failures → 502 `ai_failed` with the user message) and `saveAnswerNote(id, note)` (in-memory session only; refused otherwise).
- `practice/sessionView.ts`: `fileView` maps `answer_notes`, `coach_hints`.
- `feedback/answerNotes.ts` (new): `createAnswerNotes({ content, grader, prompts, practice })` → `note(id, answer)`: refusals (FR-011), the saved note when present, one shared promise per `id#answer`, prompt from `gradingContext` (rubric text, level, the question's entries up to that answer), one retry on `invalid_output`, text cut with `cutText`, saved via `practice.saveAnswerNote`.
- `feedback/service.ts`: exposes `note`.
- `routes/practice.ts`: `POST /sessions/:id/coach-hints`. `routes/feedback.ts`: `POST /sessions/:id/answer-notes`.
- `loops/service.ts`: unchanged (`feedback: 'end'` already); `LoopRequest` has no feedback field, so loops cannot choose another timing.
- Prompts: `grader/answer-note-system.md`, `grader/answer-note.md`, `coach/live-hint.md`.

### Web

- `practice/setupForm.ts`: `feedbackFor(type, feedback)` resets to `end` where not offered; `TypeChoice` applies it.
- `practice/SetupForm.tsx`: Feedback choices enabled per type with reasons; privacy line adds the note/hint sentence for the chosen timing.
- `practice/api.ts`: `requestCoachHint`, `requestAnswerNote`.
- `practice/CoachPanel.tsx` (new): region "Coach": hints for the current question first (newest first, "Your story bank suggests: <title>", "Offered automatically" tag), the button with its disabled reason, the busy text, a failure line, privacy line and "Hints are noted in the feedback report."; `useCoachHints` requests the automatic hint once per question.
- `practice/AnswerNotesPanel.tsx` (new): region "Answer notes": newest first, waiting and failure lines with Try again; `useAnswerNotes` requests a note for each interview answer without one once the session view includes it, while the session is active.
- `practice/LiveSessionScreen.tsx`: side column order: Answer shape (or Small talk card), Answer notes (after-each), Coach, Scratchpad; the Coach panel gets the draft (typed draft or voice review text).
- `feedback/QuestionReview.tsx`: "Notes during the interview" and "Coach hints used" lists per question; `feedback/SessionFacts.tsx` (or the report header): "Coach hints used: N".

### Complexity Tracking

| Item | Why | Simpler alternative rejected |
|------|-----|------------------------------|
| Notes requested by the browser after each turn, not started by the server inside the turn | The feedback module (rubric choice, grader) depends on practice; practice starting a note would need a callback wired after both exist, and the turn's NDJSON channel closes at `done` | A note event inside the turn stream: the stream would stay open for the grader (tens of seconds) and the next answer would wait |
| Hints in `practice/`, notes in `feedback/` | Each sits next to what it needs (live session + coach + stories; rubric + grader) without importing another module's internals | One new module for both: it would import feedback internals (rubric choice) and practice internals (live state) |

No deviation from `docs/architecture.md` (the AI jobs, storage and providers are unchanged); the architecture gets a "Live feedback and coach hints (feature 029)" paragraph.

## Project Structure

```text
specs/029-live-feedback-and-hints/
├── plan.md  research.md  data-model.md  quickstart.md  contracts/ (api.md, ui.md)  tasks.md

packages/shared/src/   practiceApi.ts liveFeedback.ts (new) sessionFile.ts api.ts index.ts
apps/server/src/       practice/ (liveSession, coachHints new, service, sessionView, errors)
                       feedback/ (answerNotes new, service)  routes/ (practice, feedback)
apps/web/src/          practice/ (SetupForm, setupForm, api, CoachPanel new, AnswerNotesPanel new, LiveSessionScreen)
                       feedback/ (QuestionReview, SessionFacts)
prompts/grader/answer-note*.md  prompts/coach/live-hint.md
e2e/practice.spec.ts  e2e/fixtures/ai-script.yaml  e2e/screenshots/screens.ts
```
