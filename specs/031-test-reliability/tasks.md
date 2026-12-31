# Tasks: Test reliability (fixed screenshot clock, flake hunt)

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md)

Tests come first in each phase (TDD). E2E and screenshots are headless Playwright.

## Phase 1: User Story 1 - Gate screenshots read the same on any day (P1)

- [X] T001 [US1] Test `appClock`: real clock when unset or empty; fixed and flowing in test mode; ignored with a warning without test mode; an unreadable value throws naming it, in `apps/server/src/clock.test.ts` (FR-001, FR-003, FR-006, FR-007)
- [X] T002 [US1] Implement `appClock` and `FIXED_NOW_ENV` in `apps/server/src/clock.ts` (plan › Server)
- [X] T003 [US1] Wire `appClock({ env, testMode: ai.testMode })` into the practice, roles, plan, coach and inbox clocks in `apps/server/src/index.ts` (FR-001)
- [X] T004 [US1] Test that every `e2e/screenshots/*.screenshot.ts` takes `test` from `e2e/support/clock.ts`, in `scripts/lib/screenshot-clock.test.ts` (FR-010)
- [X] T005 [US1] Add `e2e/support/clock.ts` (`SCREENSHOT_NOW`, `SCREENSHOT_TIME_ZONE`, `screenshotServerEnv`, `test` with `page.clock.install`) and switch `e2e/screenshots/capture.screenshot.ts` and `behind.screenshot.ts` to it (FR-002, FR-003, FR-005)
- [X] T006 [US1] Pass `serverEnv` through `webServers` in `e2e/support/servers.ts`; set `timezoneId` and `serverEnv` in `playwright.screenshots.config.ts` (FR-004)
- [X] T007 [US1] Keep the D-407 date move (no fixture change) (FR-011)
- [X] T008 [US1] Move the offers journey's decide-by dates to 2099 in `e2e/offers.spec.ts` (FR-008)
- [X] T019 [US1] Run the screenshot run once more with the Node clock of the runner and server moved 90 days ahead (a `--import` preload): it still passes and Today still reads Dec 30 (SC-002)
- [X] T009 [US1] Run `npm run screenshots -- M9` twice; check Today, Offers, History and the behind shots read the fixed day; delete `docs/milestones/M9/` (SC-001)

## Phase 2: User Story 2 - The suite does not fail at random (P2)

- [X] T010 [US2] Run the full Vitest suite 9 times (plain, shuffled, shuffled with typecheck and lint in parallel) and record failures (FR-009, SC-003)
- [X] T011 [US2] Fix the order-dependent `feedback file front matter` test (a mutation leaked into the shared report) in `packages/shared/src/feedback.test.ts`
- [X] T012 [US2] Test that the start clock takes the ready time at commit, in `apps/web/src/practice/useStartClock.test.tsx`; then make `useStartClock` a layout effect in `apps/web/src/practice/useStartClock.ts` (fixes the load-sensitive time-to-start tests in `LiveSessionScreen.test.tsx`)
- [X] T013 [US2] Run the full suite with the clock shifted (+2, +7, +20, +60, +400, −200 days) to find time bombs (FR-009)
- [X] T014 [US2] Pin the clock in `apps/web/src/roles/RoleScreen.test.tsx` and `apps/web/src/plan/PlanScreen.test.tsx` (2026 fixture dates shown without the year fail from 2027-01-01)
- [X] T015 [US2] Wait for the taxonomy in `apps/web/src/roles/PrepPanel.test.tsx` "lists upcoming rounds" (failed once when the taxonomy answered last)
- [X] T016 [US2] Record what ran, what failed and what was fixed in `docs/decisions.md` (FR-009)

## Phase 3: Polish

- [X] T017 Repeat the full Vitest runs after the fixes (at least 6, shuffled and loaded) (SC-003)
- [X] T018 `npm run test:all` green, zero skipped, under 300 s (SC-004)

## Phase 4: Convergence

- [X] T020 Make `apps/web/src/practice/DesignLayout.test.tsx` "ticks the current phase time locally" wait for the phase tick's interval before advancing the fake clock (failed once in the post-fix hunt, shuffled under load) per FR-009 (partial)
