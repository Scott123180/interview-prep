# Research: Live answer polish

## R1. One input per answer mode

- **Decision**: `AnswerArea` renders `VoicePanel` when the effective mode is push to talk or hands
  free, else `AnswerBox`. The typed draft stays in `Live` state (already there), so switching back
  to Typing shows it again; a hidden draft is never sent because the hidden box is unmounted.
  Microphone messages end with "…, or choose Typing under Answer by." The same `AnswerArea` serves
  the design and coding layouts, so the rule applies there too.
- **Rationale**: D-420; the mode switch sits directly above the input.
- **Alternatives**: a collapsed "Type instead" link inside the voice panel (two ways to switch
  modes, rejected); keep both boxes but disable one (still two boxes).

## R2. Measuring time to start

- **Decision**: a pure clock in `apps/web/src/practice/startClock.ts`:
  `{ intervals: [from, to | null][], startAt: number | null }` with `setReady(clock, ready, at)`,
  `markStart(clock, at)` (first one wins) and `startMs(clock)` = the total of the ready intervals
  clipped to `startAt`. `ready` = session active, not paused, phase `answer`, no turn streaming,
  interviewer voice not speaking. `useStartClock(turnKey, ready)` keeps it in a ref, resets it
  when a new interviewer turn arrives (`turnKey` = the transcript length while the phase is
  `answer`) and exposes `markStart(at)` and `take()` (the value for the send, or undefined).
  - Push to talk: `useVoiceAnswer` calls `onAnswerStart(now)` when a recording starts.
  - Hands free: when a transcription returns words, it calls
    `onAnswerStart(recordingStartedAt + words[0].start * 1000)`. A start in the past is fine
    because the clock sums intervals up to `startAt`. Nothing heard → no call.
  - Typing: the first change that makes the draft non-empty calls `markStart(now)`.
  - Pressing the mic while the voice is still speaking: `beforeRecord` stops the voice, the start
    falls before any ready interval, the time is 0.
- **Rationale**: only the browser knows when the voice stops; summing intervals handles pause,
  replay and the past start of hands free with one rule. No timers, so tests need no waits.
- **Alternatives**: server-side from the turn end to the recording POST minus the duration
  (cannot exclude TTS time or pauses in the browser); a ticking timer (needs fake timers, more
  state).

## R3. Storing and capping

- **Decision**: `TurnRequest.startMs` (int, 0 to 3,600,000, optional). The live session records
  `readyAt = elapsed()` when an interviewer turn (not the closing) is applied. On an answer with
  `startMs`, it stores `{ answer: n, seconds: round1(min(startMs, elapsed() - readyAt) / 1000) }`
  in `time_to_start` (front matter, written only when non-empty) and in `SessionView.timeToStart`.
  `elapsed()` already excludes paused time. Reloaded sessions read it from the file.
  Report: `summarizeStarts(entries)` → `{ answers, average, longest: { answer, seconds } }`;
  `SessionDelivery` maps the longest answer number to its question via the transcript.
  Trends: `SessionFact.starts: number[]`; `startTrend(current, earlier)` → average over all
  timed answers (one decimal), previous average, `changeOf(…, START_STEADY = 1)`; null without
  timed answers in the window.
- **Alternatives**: put `start` inside delivery entries (typed answers have no delivery entry);
  a per-question list (answers are the unit, as for delivery).

## R4. D-421 cause and parser

- **Findings**: see spec "What the D-421 investigation found" and D-442. Experiment: `claude -p
  --output-format json --json-schema '{"text":{"maxLength":20}}'` with a prompt demanding a
  71-character sentence returned `subtype: success`, `is_error: false`, `num_turns: 4`,
  `structured_output: null`, and prose in `result`. `claudeResult` returned `null` (the key is
  present), and zod then rejected the root → `invalid_output`.
- **Decision**: `structuredOf` uses `structured_output` only when it is not null/undefined; else
  parses `result` as JSON, after stripping one surrounding Markdown code fence; else throws
  `invalid_output` with detail `No structured output; the model wrote: "<first 200 chars>"`.
- **Alternatives**: retry inside the provider for every job (hides the root cause and multiplies
  cost for long jobs); larger caps (moves the cliff, does not remove it).

## R5. Caps in code, retry, detail

- **Decision**: `GradeSchema` keeps types and minimums but no `max`/`maxLength`;
  `GRADE_LIMITS = { summary: 600, evidence: 4, strengths: 4, gaps: 4, highlights: 8, outline: 6,
  nextSteps: 4, storyPoints: 20 }` in shared. `capGrade(grade)` (server `feedback/limits.ts`) keeps
  the first items and cuts the summary at the last space before 599 characters plus "…". The
  prompt lists the limits. `produce` runs `attempt()` (complete → capGrade → checkGrade) and on an
  `AiFailure` with kind `invalid_output` logs its detail, emits step `retrying` and runs it once
  more. `TurnFailure.detail` (optional) carries `AiFailure.detail` for grading failures; the
  feedback screen shows it in `<details><summary>Technical detail</summary>`.
  `GradingStepSchema` = the four steps plus `retrying`; the panel shows it as step 2 of 4 with the
  label "Asking again: the first answer couldn't be used".
- **Alternatives**: a fifth numbered step (the normal path would skip a number).
