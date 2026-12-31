# Implementation Plan: Test reliability (fixed screenshot clock, flake hunt)

**Branch**: `031-test-reliability` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

The screenshot run gets one fixed, flowing "now" (2026-12-30 09:00 America/New_York) on both sides: the server reads it from `INTERVIEW_PREP_FIXED_NOW` through a new `apps/server/src/clock.ts`, honoured only in fake-provider test mode, and passes the resulting clock to every service's existing `now` option; the browser gets it from Playwright's clock (`page.clock.install`) through a shared screenshot `test` in `e2e/support/clock.ts`; both pin `TZ` / `timezoneId`. The flake hunt runs Vitest repeatedly (plain, shuffled, under load, and with the clock shifted forward) and fixes what fails.

## Technical Context

**Language/Version**: TypeScript (strict), Node 22

**Primary Dependencies**: existing only (Playwright's clock API, Vitest)

**Storage**: none; fixture files stay as they are (D-407 move kept)

**Testing**: Vitest units for `clock.ts` and for the screenshot-clock guard; the screenshot run twice; `npm run test:all`

**Target Platform**: local dev machine (test infrastructure)

**Project Type**: web application (`apps/server`, `apps/web`, `packages/shared`) plus `e2e/` and `scripts/`

**Performance Goals**: no change to suite time (under 300 s; currently about 45 s)

**Constraints**: the fixed clock never affects `npm run dev` or a real-provider start; E2E journeys keep the real clock

**Scale/Scope**: one server module and its wiring in `index.ts`; screenshot config and support; one E2E date change; test fixes the hunt finds

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Spec-first | Spec, clarifications (D-494 to D-498) and this plan precede code |
| II. TDD, fast | `clock.ts` and the guard test-first; flake fixes are test fixes; no sleeps added |
| III. Headless E2E | Screenshots and E2E stay headless; the browser clock is Playwright's, no headed mode |
| IV. Files are truth | No new files or formats in the library |
| V. AI behind interfaces | No AI change; the fixed clock requires the fake provider |
| VI-VII. Suggestions, UI | No app behaviour or UI change |
| VIII. Modular code | One small clock module; services keep their injected `now` options (already there) |
| IX. Review | analyze, converge, code review |

Result: PASS. Re-check after design: PASS.

## Design

### Server

- `apps/server/src/clock.ts` (new): `FIXED_NOW_ENV = 'INTERVIEW_PREP_FIXED_NOW'`; `appClock({ env, testMode, realNow?, log? })` → `{ now: () => number, fixedAt: number | null }`.
  - Unset → real `Date.now`, `fixedAt: null`.
  - Set with `testMode` false → real clock and one warning line ("ignored: only with the fake AI provider").
  - Set and unreadable (not an ISO instant `Date.parse` accepts) → throws with the value named.
  - Set with `testMode` → `now() = fixedAt + (realNow() - startedAt)`, one info line naming the instant.
- `apps/server/src/index.ts`: `const clock = appClock({ env, testMode: ai.testMode })`; `createApp` gets `practice`, `roles`, `inbox`, `plan` and `coach` clocks set to `clock.now`. These already fan out to feedback and loops (practice clock), stories, offers and research (roles clock), picks (plan clock), coach and Today (plan/coach clocks).

### Screenshot run

- `e2e/support/clock.ts` (new): `SCREENSHOT_NOW = '2026-12-30T09:00:00-05:00'`, `SCREENSHOT_TIME_ZONE = 'America/New_York'`, `screenshotServerEnv` (`INTERVIEW_PREP_FIXED_NOW`, `TZ`), and `test` = Playwright's `test` with a `page` fixture that runs `page.clock.install({ time: SCREENSHOT_NOW })` before the test uses the page; re-exports `expect`.
- `e2e/support/servers.ts`: `webServers` takes an optional `serverEnv` merged into the API server's env (E2E passes none).
- `playwright.screenshots.config.ts`: `timezoneId: SCREENSHOT_TIME_ZONE`; `webServers({ …, serverEnv: screenshotServerEnv })`.
- `e2e/screenshots/*.screenshot.ts`: import `test`/`expect` from `../support/clock.ts`.
- `scripts/lib/screenshot-clock.test.ts` (new): every `e2e/screenshots/*.screenshot.ts` imports `test` from `../support/clock.ts`, never from `@playwright/test`.

### E2E

- `e2e/offers.spec.ts`: decide-by 2027-01-24 / 2027-01-30 → 2099-01-24 / 2099-01-30 (texts unchanged). Other journeys already build dates relative to now or use 2099.

### Flake hunt (research.md R3)

- Scratchpad script: 9+ full Vitest runs (plain, `--sequence.shuffle`, shuffled with typecheck + lint in parallel); a Node `--import` preload shifting `Date` forward (+60, +400 days) to find time bombs. Fixes go into the failing tests (or code if the code is wrong) and are recorded in `docs/decisions.md`.

## Complexity Tracking

None: no deviation from `docs/architecture.md`.
