# Research: Test reliability

## R1. Server clock injection

- **Decision**: one env var (`INTERVIEW_PREP_FIXED_NOW`) read once in `clock.ts`, passed through the `now` options `createApp` already has for every date-aware service.
- **Rationale**: services already take `now` for tests (roles, plan, practice, feedback, loops, stories, offers, research, inbox, picks, coach); Today and Trends read the plan's `today`, and History computes week headings in the browser. Nothing new to thread.
- **Not wired**: the content snapshot's `loadedAt`, the speech cache's age check, the AI status "checked" time and the question importer's created stamp: none decides "today" on a screenshot.
- **Alternatives**: monkey-patching `Date` in the server process (hides real bugs, affects timers and libraries); `libfaketime` (not installed, OS-specific).

## R2. Browser clock

- **Decision**: `page.clock.install({ time })` before navigation. Time flows from the instant; `setTimeout`, `setInterval`, `requestAnimationFrame` and `performance` keep firing in real time unless paused, so recording timers and polling work.
- **Alternatives**: `setFixedTime` (Date frozen: recording time stays 0:00 and the voice-review shots wait forever); `addInitScript` Date patch (re-implements what Playwright ships).

## R3. Flake hunt method

- Plain, shuffled, and shuffled-under-load full Vitest runs (load: typecheck and lint in parallel, as in `test:all`).
- Time bombs: a preload (`node --import`) that shifts `Date.now()` and `new Date()` forward by N days in every Vitest worker, then a full run.
- Static scan: tests using `new Date()` / `Date.now()` without an injected clock, fixed paths under the temp dir, wall-time assertions.

## R4. The fixed instant

- **Decision**: 2026-12-30T09:00:00-05:00 (see spec Clarifications). Checked against fixtures: latest past fixture date 2026-12-28 (offers, priorities); earliest future date 2027-01-06 (Kestrel); plan 2026-12-21 + 4 weeks; behind shots move the plan to 2026-12-14 so week 1 is two weeks ago.
