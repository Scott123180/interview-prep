# Implementation Plan: Live answer polish

**Branch**: `026-live-answer-polish` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

Five fixes from your M9 feedback (D-417 to D-421), all inside existing modules:

- **One input per mode** (web): `AnswerArea` renders the `VoicePanel` or the `AnswerBox`, never
  both; the typed draft lives in the page state, so it survives a switch. Microphone messages
  point to "Answer by" (research R1).
- **Time to start** (shared, server, web): a pure client clock (`practice/startClock.ts`) adds up
  the intervals in which the question is delivered (turn finished, not paused, interviewer voice
  silent) and stops at the first start: mic press (push to talk), first typed character (typing),
  or the first heard word (hands free: recording start + the first word's offset from the
  transcript). The answer's POST carries `startMs`; the live session caps it at the session time
  since the last interviewer turn and stores `time_to_start: [{ answer, seconds }]` in the
  session front matter. The session view, the report Delivery card, History facts and a Trends
  tile read it (research R2, R3).
- **Answer shape panel** (web): word count for the current question (sent answers + draft or
  review text), "No answer yet for this question" at zero; Delivery block headed "This answer
  (not sent yet)" or "Last voice answer · Question N[, follow-up]"; "Time to start, last answer"
  line.
- **Grading reliability** (shared, server, web, prompt): the AI-facing `GradeSchema` loses its
  upper caps (minimums stay); `feedback/limits.ts` trims to `GRADE_LIMITS` after parsing; the
  grader prompt names the limits; `claudeResult` falls back to the result text (bare JSON or one
  code fence) when `structured_output` is null and quotes the start of the prose otherwise;
  `produce` retries once on an `invalid_output` failure from the call or the checks, with a
  `retrying` step; `TurnFailure` gains an optional `detail` shown under "Technical detail" on the
  feedback screen (research R4, R5).

## Technical Context

**Language/Version**: TypeScript strict, Node.js ≥ 22

**Primary Dependencies**: existing only (Hono, React, zod, yaml); no new packages

**Storage**: `sessions/<id>/session.md` front matter gains an optional `time_to_start` list
(written only when non-empty, so typed sessions without timing keep the old shape). No other file
changes.

**Testing**: Vitest — shared (`summarizeStarts`, schemas), server (`claudeResult` fallbacks,
`capGrade`, feedback retry with the fake provider, live session storing and capping `startMs`,
session view, facts, `startTrend`), web (`startClock` pure tests, `AnswerArea` one input, the
answer shape panel labels and counts, `DeliveryCard` line, `TrendsPanel` tile, `GradingPanel`
retry label and failure detail). Playwright headless: `e2e/voice.spec.ts` updated (no typed box in
push to talk, switch to Typing, time to start in the file and on the report), `e2e/trends.spec.ts`
tile check if fixtures carry timing; gate screenshots updated for the changed live states.

**Target Platform**: local web app (127.0.0.1)

**Project Type**: web application (npm workspaces)

**Performance Goals**: no new polling; the clock ticks only on state changes (no timers).

**Constraints**: constitution II (fake provider, no sleeps: the clock takes an injectable `now`),
III (headless), IV (files are the source of truth; old files load), V (no silent provider change:
the retry uses the same job setting), VII (360 px, accessible).

**Scale/Scope**: ~15 source files touched, one new web module, one new server module.

## Constitution Check

| Principle | Status |
|-----------|--------|
| I Spec-first | Spec, clarifications (D-443 to D-447), this plan |
| II TDD, fast | Tests first per task; unit-heavy, E2E only extends existing journeys |
| III Headless E2E | Existing headless config; fake STT and fake mic |
| IV Files | `time_to_start` in front matter, schema-validated with field-named errors; old files default `[]` |
| V Providers | Parser change stays inside the Claude provider; retry uses the same job; schemas still validated (zod after trimming) |
| VI Suggestions | Nothing inferred by AI changes data silently |
| VII UI | One primary action per state; disclosure is a native `<details>`; 360 px kept |
| VIII Small modules | `startClock.ts` and `limits.ts` are small pure modules; public interfaces only |
| IX Review | analyze, code review, converge |

Post-design re-check: no violations.

## Project Structure

### Documentation (this feature)

```text
specs/026-live-answer-polish/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── delivery.ts          TimeToStartEntrySchema, summarizeStarts, MAX_START_MS
├── sessionFile.ts       time_to_start front matter key
├── practiceApi.ts       TurnRequest.startMs, SessionView.timeToStart, TurnFailure.detail
├── feedback.ts          GradeSchema without upper caps, GRADE_LIMITS, 'retrying' step
├── trendsApi.ts         StartTrendSchema, TrendsView.start
└── change.ts            START_STEADY
apps/server/src/
├── ai/claude/events.ts          structured_output null fallback + detail
├── feedback/limits.ts (new)     capGrade
├── feedback/service.ts          one retry on invalid_output, detail in failure
├── practice/liveSession.ts      turn-ready time, capped startMs, time_to_start
├── practice/sessionFile.ts      write time_to_start only when non-empty
├── practice/sessionView.ts      timeToStart from the file
├── practice/service.ts, routes/practice.ts   pass startMs
├── history/facts.ts             starts per session
└── trends/compute.ts            startTrend
prompts/grader/system.md         the limits
apps/web/src/
├── practice/startClock.ts (new)  pure clock
├── practice/LiveSessionScreen.tsx  AnswerArea one input, clock wiring, panel props
├── practice/AnswerShapePanel.tsx   word count, labels, time to start line
├── practice/useLiveSession.ts, api.ts  send startMs
├── voice/useVoiceAnswer.ts, VoicePanel.tsx, recorder.ts  onAnswerStart, messages
├── voice/DeliveryPanel.tsx       DeliveryCard time-to-start line
├── history/TrendsPanel.tsx       Time to start tile
└── feedback/GradingPanels.tsx, FeedbackScreen.tsx  retrying label, Technical detail
```

**Structure Decision**: existing web app layout; no new workspace or package.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Time measured in the browser, trusted by the server within a cap | Only the browser knows when the interviewer voice stops speaking | A server-only measure would count the spoken question (often 10 s or more) as hesitation |
| One automatic grading retry | A nondeterministic model may still end without a structured answer after the root-cause fix | No retry shows the failure for a problem a second try nearly always clears (D-421 evidence) |
