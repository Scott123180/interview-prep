# Implementation Plan: Typed mock interview

**Branch**: `006-text-mock-interview` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Add Practice's "All options" setup and a typed live interview with the 005 interviewer job, saved
as Markdown in the library. A new server module `practice/` plans the questions (source, level,
never practiced first), runs a session as a small state machine around one
`forJob('interviewer').openConversation`, drives each turn with prompt files from
`prompts/interviewer/` (D-075 markers), streams each turn to the browser as NDJSON over a POST
(R1), and rewrites `sessions/<id>/session.md` atomically after every change. The shared package
gets the setup, view, turn-event and session-file schemas plus a transcript format that reads back
exactly. The web app gets a `practice/` module: the Practice screen (tabs, setup form), the live
screen in focus mode (header, streaming conversation, answer box, STAR panel, scratchpad, pause,
end, Try again) and a session-saved page that 007 turns into the report. Question detail's
"Practice this question" becomes a link. Four interviewer personas are seeded.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+ (25 on the dev machine), ESM

**Primary Dependencies**: existing only: Hono 5 (`hono/streaming`), zod 4, yaml 2, gray-matter
through 002's `parseFrontMatter`, React 19, react-router. No new packages.

**Storage**: library `sessions/<id>/session.md` + `scratchpad.md` (atomic writes, serialized per
session); built-in `content/personas/*.md`; repo `prompts/interviewer/*.md`. Live sessions in
memory (a `Map` by id) while the server runs.

**Testing**: Vitest. Shared: schemas, transcript render/parse round trip. Server: selection,
steps, marker filter, prompts rendering (real prompt files), session file read/write, live
session state machine with a scripted interviewer (success, follow-up cap, time up, failure +
retry with resume, disconnect, pause, end), routes in-process via `app.request` including NDJSON
reading. Web: setup defaults/prefill (pure), STAR cues (pure), NDJSON reader, Practice screen,
live screen with stubbed `fetch` streams, session page, question detail link. E2E (headless,
fake provider, `AI_FAKE_SCRIPT`): `e2e/practice.spec.ts` with two journeys; a11y spec gains
`/practice`.

**Target Platform**: local machine, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: first interviewer words shown as soon as the provider streams them
(SC-002); session file writes are small (< 100 KB) and atomic

**Constraints**: no real CLI in tests; scratchpad never in any AI message (SC-005); no fallback;
360 px; functions ≤ 30 lines except those in Complexity Tracking; suite well under 300 s

**Scale/Scope**: 8 API routes (1 content, 7 sessions), 3 screens, ~10 prompt files, 4 personas

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-074–D-078), plan decisions (D-079–D-085) logged | Pass |
| II. TDD, targeted, fast | tests first per task; fake provider and scripted interviewer; injected clock and random; no sleeps (browser polling only in the app, not in tests) | Pass |
| III. Headless E2E | two journeys against the fake provider and the temp library | Pass |
| IV. Files are truth | sessions are Markdown with validated front matter; prompts and personas are files; errors name file and field | Pass |
| V. AI behind interfaces | only `forJob('interviewer')`; setting recorded; typed failures with retry on the same provider; what leaves the machine stated on Practice | Pass |
| VI. Suggestions | n/a (the STAR panel is a live aid, nothing applied) | Pass (n/a) |
| VII. Simple, accessible UI | one primary action per screen (Start / Send answer / See your session); fieldsets with legends; log + status regions; 360 px stacking | Pass |
| VIII. Small, modular, typed | new `practice/` modules (server and web) with `index.ts`; 003 helpers exported through its index | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/006-text-mock-interview/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/files.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
content/personas/{friendly-recruiter,hiring-manager,bar-raiser,staff-engineer}.md
prompts/interviewer/system.md open.md answer.md resume.md
prompts/interviewer/step-{follow-up-or-next,next,follow-up-or-close,close}.md
prompts/interviewer/types/{default,behavioral,people-management,open-ended}.md
packages/shared/src/
├── practiceApi.ts        PracticeSetup, PracticeSource, SessionLength, TranscriptEntry,
│                         SessionView, TurnEvent, TurnRequest, ScratchpadRequest, PersonaList,
│                         plannedQuestionCount, timeLimitMs, LIVE_TYPES / LATER_TYPES
├── sessionFile.ts        SessionFrontMatterSchema, renderTranscript, parseTranscript
├── api.ts                ApiErrorCodes + no_library?, session_busy, session_ended, session_paused
└── index.ts              re-exports
apps/server/src/
├── ai/runtime.ts         JobAi.setting()
├── ai/fake/provider.ts   records `send` calls; `{ fail }` items in conversation scripts
├── questionBank/index.ts also exports writableLibrary, writeFileAtomic, serialized
├── routes/content.ts     GET /personas
├── practice/
│   ├── index.ts          public: createPracticeService, PracticeError, readSessionFile
│   ├── errors.ts         PracticeError(code, message, status, field?)
│   ├── selection.ts      planQuestions (candidates by source, never practiced first)
│   ├── steps.ts          nextStep(state), turnKind(step, marker) (pure)
│   ├── markers.ts        createMarkerFilter (streaming strip of [[...]] markers)
│   ├── interviewerPrompts.ts  system prompt and messages from prompts/interviewer
│   ├── sessionFile.ts    render/read session.md (front matter + transcript), issues
│   ├── store.ts          folder allocation, writes (atomic, serialized), scratchpad
│   ├── channel.ts        a tiny async queue (turn task → HTTP response)
│   ├── liveSession.ts    the state machine for one session
│   └── service.ts        registry: create, get (live or file), turn, pause, resume, end, scratchpad
├── routes/practice.ts    the session routes (NDJSON via hono/streaming)
└── app.ts                wires the practice service
apps/web/src/
├── practice/
│   ├── index.ts          PracticeScreen, LiveSessionScreen, SessionSavedScreen
│   ├── api.ts            personas, sessions, streamTurn (NDJSON reader)
│   ├── ndjson.ts         line splitting of a byte stream (pure)
│   ├── setupForm.ts      defaults, prefill, options (pure)
│   ├── answerShape.ts    STAR cues (pure)
│   ├── PracticeScreen.tsx  SetupForm.tsx  ChoiceGroup.tsx
│   ├── LiveSessionScreen.tsx  useLiveSession.ts  SessionHeader.tsx  Conversation.tsx
│   ├── AnswerBox.tsx  AnswerShapePanel.tsx  ScratchpadPanel.tsx
│   └── SessionSavedScreen.tsx
├── ui/Tabs.tsx           moved from questionBank (shared by both screens)
├── questionBank/QuestionDetailScreen.tsx  "Practice this question" link
├── shell/destinations.ts Practice built (milestone null)
├── App.tsx               /practice, /live/:id (outside AppLayout), /feedback/:id
└── styles/base.css       chips, chat, live layout
e2e/practice.spec.ts  e2e/fixtures/ai-script.yaml  e2e/support/servers.ts (AI_FAKE_SCRIPT)
```

**Structure Decision**: one server module `practice/` and one web module `practice/`, each with
an `index.ts`. The server module uses only the public interfaces of `ai/`, `content/` and
`questionBank/`. `Tabs` moves to `apps/web/src/ui/` so two modules can share it without importing
each other's internals.

## Key design points

- **Session state** (data-model.md): planned questions, asked count, follow-ups on the current
  question, transcript, phase, status, pause bookkeeping, pending message, failure, a conversation
  (opened lazily, replaced after a failure), and a write queue. Every mutation ends with a
  `persist()` that renders the whole file and writes it atomically.
- **Turn** (R2, R3): `startTurn(answer?)` validates the phase, records the answer (persisted),
  computes the pending message, sets `busy` and launches a task that sends it, filters markers,
  pushes `text` events, and on completion appends the interviewer entry, updates counters/phase,
  persists and pushes `done`; on `AiFailure` it closes the conversation, records `failure` and
  pushes `failure`. The task's events go into a `channel` the route drains into NDJSON.
- **Steps**: `nextStep({asked, planned, followUps, timeUp})` → one of four steps; the opening
  is its own step. `turnKind(step, marker)` resolves the marker against what the step allows.
- **Questions**: planned at creation (R6); a question id is added to `questions` when the
  interviewer turn that asks it completes.
- **Time** (R9): injected `now()`; `timeUp` = minute length and `elapsed ≥ limit`.
- **Reading files**: `GET /sessions/:id` for a non-live id reads `session.md`, validates it and
  builds a view (status `interrupted` without `ended`).
- **Web live state**: `useLiveSession(id)` holds the view, the streaming text and the draft;
  `streamTurn` feeds `text` events into the streaming bubble; `done`/`failure` replace the view.
  The countdown ticks with `setInterval` from the last view's `remainingMs`/`elapsedMs`.

## Plan decisions (logged in docs/decisions.md)

- D-079: NDJSON over a POST fetch stream for interviewer turns (R1).
- D-080: a turn runs to completion on the server even if the browser disconnects (R2).
- D-081: Try again restarts the conversation with a resume prompt carrying the transcript (R4).
- D-082: transcript format with line escaping; `session.md` replaces the README's
  `transcript.json` (R5).
- D-083: length choices and planned counts; minute lengths stop asking new questions when time is
  up instead of cutting off a turn (FR-006).
- D-084: the live screen omits the wireframe's coach panel (M4), replay/show-text (M5 voice) and
  filler count (M5); feedback "after each answer" is refused until 007.
- D-085: small 005/003 interface additions: `JobAi.setting()`, fake provider `send` log and
  `{ fail }` turns, 003 file helpers exported, `GET /api/personas`; `Tabs` moved to `ui/`.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createLiveSession` (liveSession.ts) and `createPracticeService` are closures past 30 lines | Each holds one session's (or the registry's) shared state; inner functions stay under 30 lines | Splitting the closure passes the mutable session state around explicitly and spreads one lifecycle over files |
| `useLiveSession` hook and `SetupForm` component past 30 lines | A hook with view, stream and timer state; a form with seven groups | Splitting further scatters one screen's state |
| `createSessionStore` and `createInterviewerPrompts` closures past 30 lines | Each is a small factory returning a few short functions over shared state (a write queue; a prompt loader) | Splitting them into free functions would pass the queue and loader around every call and spread one concern over several exports |
| `parseTranscript` is a line-state machine | One pass over lines with section and entry state | A Markdown AST parser would not give back the exact text with escapes |
