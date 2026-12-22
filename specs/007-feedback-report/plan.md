# Implementation Plan: Feedback report

**Branch**: `007-feedback-report` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Grade a finished typed mock interview against a rubric file with one structured `grader` call,
check every quote against the candidate's own answers, save the result as
`sessions/<id>/feedback.md`, and show it on the feedback screen (`/feedback/:id`), which replaces
006's "Session saved" page. A new server module `feedback/` chooses the rubric, renders the grader
prompts from `prompts/grader/`, runs one grading per session at a time (progress steps streamed as
NDJSON over the POST that starts it, D-079 pattern), validates and repairs quotes, and reads and
writes the report file. The shared package gets the grade (AI output), report file and API
schemas. The web app gets a `feedback/` module: the screen with grading progress, typed failures
with Try again, the hiring signal, rubric bars, per-question reviews with highlighted answers and a
stronger outline, next steps, Grade again with confirmation, and Retry this question through 006's
Practice prefill. Five rubric files are seeded and the rubric schema gains optional `tracks` and
per-dimension `signals`.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing only: Hono (`hono/streaming`), zod 4, yaml 2, 002's
`parseFrontMatter`, React 19, react-router. No new packages.

**Storage**: library `sessions/<id>/feedback.md` (atomic write through 003's `writeFileAtomic`);
built-in `content/rubrics/*.yaml`; repo `prompts/grader/*.md`. Running gradings and the last
failure per session are held in memory.

**Testing**: Vitest. Shared: grade/report/file schemas. Server: rubric choice (pure), quote
matching and repair (pure), grade checks (pure), prompt rendering with the real prompt files,
feedback file render/read round trip, grading service with scripted fake grader outputs (valid,
invented quotes, missing dimension, typed failure, concurrent join, replace), routes in-process.
Seed content test: the five rubrics load with no issues. Web: highlight segments (pure), retry
setup (pure), screen states with stubbed fetch (auto-grade, grade button, progress, failure + Try
again, report, collapse rule, Grade again confirm, nothing to grade). E2E (headless, fake provider):
`e2e/feedback.spec.ts`, one journey; `e2e/practice.spec.ts` updated for the new screen.

**Target Platform**: local machine, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: the report screen renders from the file without an AI call; grading time is
the provider's (limit 5 minutes)

**Constraints**: no real CLI in tests; scratchpad never sent; no fallback; 360 px; functions ≤ 30
lines except Complexity Tracking; suite well under 300 s

**Scale/Scope**: 2 API routes, 1 screen (replacing one), 2 prompt files, 5 rubric files

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-089–D-093), plan decisions (D-094–D-099) logged | Pass |
| II. TDD, targeted, fast | tests first per task; scripted fake grader outputs incl. invalid ones; no sleeps | Pass |
| III. Headless E2E | one journey end → report → retry against the fake provider | Pass |
| IV. Files are truth | report is Markdown with validated front matter; rubrics and prompts are files; issues name file and field | Pass |
| V. AI behind interfaces | only `forJob('grader').complete` with a zod schema; typed failures, Try again on the same job, no fallback; screen states that the transcript goes to the grader's provider | Pass |
| VI. Suggestions | grade labeled AI-inferred with rubric, provider, model, effort and date; quotes are verifiable sources; nothing is applied to plans | Pass |
| VII. Simple, accessible UI | one primary action per state; signal and highlights carry text labels, not only colour; `role="status"` progress; 360 px stacking | Pass |
| VIII. Small, modular, typed | new `feedback/` modules (server, web) with `index.ts`; practice exports `createChannel`; `readNdjson` moves to `web/src/api/` | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/007-feedback-report/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/files.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
content/rubrics/{behavioral-em,behavioral-ic,people-management,leadership-strategy,general}.yaml
content/questions/people-management/{strategy/*,org-design/*}.md   rubric: leadership-strategy
prompts/grader/system.md  prompts/grader/session.md
packages/shared/src/
├── content.ts            RubricFileSchema: optional tracks; dimension signals
├── contentApi.ts         RubricSchema: tracks
├── feedback.ts           HIRING_SIGNALS, GradeSchema (AI output), FeedbackFrontMatterSchema,
│                         FeedbackReport, FeedbackView, GradeEvent, GradeRequest, GRADING_STEPS
├── api.ts                ApiErrorCodes + report_exists, nothing_to_grade, session_active, no_rubric
└── index.ts              re-exports
apps/server/src/
├── content/parse.ts      rubric tracks/signals through (schema only)
├── practice/index.ts     also exports createChannel; service message for after-each updated
├── feedback/
│   ├── index.ts          public: createFeedbackService, FeedbackService
│   ├── rubricChoice.ts   chooseRubric (pure)
│   ├── quotes.ts         findQuote (normalize + map back), pure
│   ├── checkGrade.ts     grade → report parts: dimension/question coverage, quote repair, drop rule
│   ├── graderPrompts.ts  system + session prompt from prompts/grader (rubric and transcript text)
│   ├── feedbackFile.ts   render (front matter + body) and read feedback.md
│   ├── context.ts        gradable answers, blocked reason, level/track from a SessionView
│   └── service.ts        view, grade (run/join, steps, failures, replace)
├── routes/feedback.ts    GET/POST /sessions/:id/feedback
└── app.ts                wires the feedback service (shares the practice service)
apps/web/src/
├── api/ndjson.ts         moved from practice/ (shared reader)
├── feedback/
│   ├── index.ts          FeedbackScreen
│   ├── api.ts            getFeedback, streamGrade
│   ├── highlight.ts      highlightSegments (pure)
│   ├── retry.ts          retryLink (pure)
│   ├── useFeedback.ts    view + grading state, auto-grade once
│   ├── FeedbackScreen.tsx  SessionFacts.tsx  QuestionReview.tsx
│   ├── GradingPanels.tsx   GradingPanel, GradePrompt, FailurePanel, Blocked, GradeAgain
│   ├── ReportPanels.tsx    ReportSource, SignalPanel, RubricPanel, NextSteps
│   └── fixtures.ts         test-only
├── api/ndjson.ts         also postNdjson (shared by practice turns and grading)
├── test/fakeApi.tsx      test-only generic fetch stub and router render
├── practice/             SessionSavedScreen removed; live screen passes { grade: true } on end;
│                         "After each answer" note updated
├── App.tsx               /feedback/:id → FeedbackScreen
└── styles/base.css       signal scale, bars, highlight marks
e2e/feedback.spec.ts  e2e/practice.spec.ts  e2e/fixtures/ai-script.yaml (grader/system answer)
```

**Structure Decision**: one server module `feedback/` and one web module `feedback/`, each with an
`index.ts`. The server module uses the public interfaces of `ai/`, `content/`, `practice/` (to read
a session as a `SessionView`) and `questionBank/` (`writeFileAtomic`). The NDJSON reader moves to
the web `api/` folder so practice and feedback share it.

## Key design points

- **Context** (`context.ts`): from `practice.get(id)`: answered question numbers (≥ 1 answer),
  each with its id, title, signals (from the content), interviewer/candidate entries; blocked
  reason when `status === 'active'` or nothing was answered; track of the level from the scale.
- **Rubric choice** (research R2): majority of answered questions' `rubric` refs that exist (tie →
  earliest); else rubrics listing the type whose tracks include the level's track (no tracks =
  both), preferring id = type, then by id; else `general`; none → `no_rubric`.
- **Grading run** (`service.ts`): one entry per session id `{ step, subscribers, done }`.
  `grade(id, replace)` joins a running entry; otherwise checks blocked/exists and starts the task:
  `preparing` (context, rubric, prompts) → `grading` (`forJob('grader').complete`, 300 s limit) →
  `checking` (`checkGrade`) → `saving` (render + atomic write). Each subscriber gets a channel of
  `GradeEvent`s; the task runs to its end whatever happens to the responses.
- **Checks** (research R3): unknown dimensions/questions dropped; a missing rubric dimension or
  answered question → `invalid_output`; quotes repaired or dropped; > half dropped →
  `invalid_output`. Counts of repaired/dropped quotes are kept in the file.
- **File** (`feedbackFile.ts`): front matter (snake_case, contracts/files.md) is the source of truth;
  the body is generated; reading validates and names the dotted field.
- **Web**: `useFeedback(id, autoGrade)` loads the view, starts grading once when arriving with
  router state `{ grade: true }` and state `none`, attaches when the view says `grading`, and
  reads `GradeEvent`s into a step and the final view or failure.

## Plan decisions (logged in docs/decisions.md)

- D-094: one grader call per session (sessions are ≤ 6 questions, answers ≤ 20 000 characters);
  the call gets a 300 s limit, above D-066's 180 s default for one-shot jobs.
- D-095: session rubric = majority of answered questions' rubric refs, else the type's default for
  the level's track (`tracks` added to rubrics), else `general`; seeded strategy and org-design
  questions name `leadership-strategy`.
- D-096: quotes are matched after normalizing case, whitespace, quote marks and dashes and
  replaced by the exact passage; unmatched quotes are dropped; more than half dropped → unusable
  answer (Try again).
- D-097: grading progress streams as NDJSON over `POST /sessions/:id/feedback`; a second POST
  joins the running grade; grading runs to its end if the page goes away.
- D-098: grading starts automatically only when arriving from the live screen (router state); a
  session link shows "Grade this session".
- D-099: omitted wireframe parts: Listen to feedback (M5), audio replay (M5), Save as story (story
  bank), next steps added to the plan with Undo (M4), Debrief with coach (M4); next steps show a
  note instead. Retry this question = Practice prefilled with the question, one question, and the
  session's level, persona and pushback.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createFeedbackService` closure past 30 lines | Holds the running gradings and last failures shared by `view` and `grade`; inner functions stay ≤ 30 lines | Free functions would pass both maps around every call |
| `useFeedback` hook past 30 lines | One screen's view, grading step and failure state with auto-start | Splitting scatters one state machine over hooks |
| Grader timeout 300 s instead of D-066's 180 s | High-effort grading of a whole session can take minutes | Per-question calls would multiply cost and lose the session-level signal |
