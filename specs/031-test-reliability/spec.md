# Feature Specification: Test reliability (fixed screenshot clock, flake hunt)

**Feature Branch**: `031-test-reliability`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap feature 031 (M9 Polish): "A fixed clock for the screenshot run, so fixture dates stop going stale (D-407); find and fix the one-off Vitest failure of D-376". Your input D-430 ("a fixed clock for screenshots, and the D-376 flaky test"). No wireframe screen applies; nothing changes in the app as you use it.

## Clarifications

### Session 2026-12-31

- Q: Which fixed instant should the screenshot run use? → A: Wednesday 2026-12-30, 09:00 in America/New_York (14:00 UTC). It is after every fixture's past date (offers and priorities 2026-12-28), before every future one (Kestrel 2027-01-06, Northwind 2027-01-14, decide-by 2027-01-24 and 2027-01-30), puts the plan in week 2, reads "Good morning", and is the day the approved M8 gate screenshots were taken, so they stay the baseline.
- Q: Should the D-407 date move (Kestrel's recruiter screen 2026-12-23 → 2027-01-06) be kept or reverted? → A: Kept. The fixed instant has to be on or after 2026-12-28 (the offers), so 2026-12-23 would be a past round still marked not done and "Coming up" would lose Kestrel; the moved date is what the approved M8 screenshots show.
- Q: Should the fixed clock stand still or flow? → A: It flows from the fixed instant at the normal rate (server: fixed instant plus real time elapsed since start; browser: an installed clock starting at the instant), so live interview timers, recording time and time to start work.
- Q: How is the fixed clock kept out of normal use? → A: The server honours it only with the fake AI provider (test mode) and logs a line when it is active; with a real provider it is ignored with a warning. Only the screenshot configuration sets it.
- Q: What happens to date-fragile E2E journeys? → A: They keep the real clock; hard-coded dates that would expire are moved far ahead (the offers journey's decide-by dates go from 2027 to 2099, which keeps the "Jan 24" text). Journeys that already build dates relative to now are unchanged.

## Background

- **D-407** (M8 gate): the `today-coming-up` gate screenshot failed because the screenshot run used the real clock and a fixture round date (Kestrel's recruiter screen, 2026-12-23) had passed, so Today's "Coming up" was empty. The date was moved to 2027-01-06 by hand. The screenshot fixtures (roles and their rounds, the plan's weeks, sessions, the story rehearsal, two offers with decide-by dates, a loop, a coach check-in) were written between 2026-12-21 and 2026-12-28, so every gate drifts a little further from them.
- **D-376** (022): one `test:all` run had a single unit-test failure that was not captured and did not reproduce. Since then 028 fixed a timing-sensitive Coach screen test that failed once in a full run, and 030 split the accessibility journey after a load timeout (D-493).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gate screenshots read the same on any day (Priority: P1)

The orchestrator (or you) runs `npm run screenshots -- M<n>` at a milestone gate. Whatever the real date, every screen shows the fixtures as they were meant to be read: the plan in its second week, Kestrel's recruiter screen and Northwind's onsite coming up, the offers with days left, last week's coach check-in, recent sessions in History and Trends.

**Why this priority**: a gate that fails or shows empty panels because the calendar moved wastes a review round, and it gets worse every day.

**Independent Test**: run the screenshot command twice; both runs pass and the Today shot shows the same greeting day, plan week and "Coming up" round, regardless of the machine's date.

**Acceptance Scenarios**:

1. **Given** the real date is any day after the fixtures were written, **When** the screenshot run starts, **Then** the app server and the browser both treat "now" as the one fixed screenshot instant, in one fixed time zone.
2. **Given** the screenshot run, **When** a live interview is captured (recording time, interviewer turns), **Then** time still moves forward from the fixed instant, so timers and recordings behave normally.
3. **Given** `npm run dev`, a production start, or any start with a real AI provider, **When** the app runs, **Then** it uses the real clock, even if the fixed-clock setting is present by mistake.

---

### User Story 2 - The test suite does not fail at random (Priority: P2)

You or the orchestrator run `npm run test:all`. It passes or fails on the code, not on load, test order, the time of day or the calendar date.

**Why this priority**: a flaky suite hides real failures and costs reruns; D-376 was never explained.

**Independent Test**: repeated full unit-test runs (plain, shuffled, and under extra load) all pass; tests that depended on the wall clock or a hard-coded future date no longer do.

**Acceptance Scenarios**:

1. **Given** the full unit-test suite, **When** it runs several times in a row, in shuffled order, and alongside typecheck and lint, **Then** every run passes.
2. **Given** a test or journey that compares a hard-coded date with the real date (a "time bomb"), **When** the real date passes it, **Then** the test still passes because its dates are relative to now, far in the future, or read from a fixed clock.
3. **Given** the hunt finds nothing failing, **Then** the decision log says so plainly, with what was run.

### Edge Cases

- The behind-schedule shots move the fixture plan a week earlier; with the fixed instant they must still show "behind" and the catch-up screen.
- A run that crosses midnight in real time must not change the screenshot day (the fixed instant is mid-morning, and runs last about a minute).
- An invalid fixed-clock value fails the screenshot run at server start rather than silently using the real clock.
- The machine's own time zone differs from the fixtures' (the screenshot run pins one zone for server and browser).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The screenshot run MUST give the app server one fixed starting instant for "now"; every server service that decides "today" (roles, plan, practice, feedback, loops, stories, offers, research, inbox, picks, coach, Today) MUST read it.
- **FR-002**: The screenshot run MUST give the browser the same starting instant, so screens that compute dates in the page (greetings, week headings, days left, recording timers) agree with the server.
- **FR-003**: Time MUST flow forward from the fixed instant at the normal rate, on both sides.
- **FR-004**: The screenshot run MUST pin one time zone for the server and the browser.
- **FR-005**: The fixed instant MUST be chosen so every screenshot fixture reads sensibly: no fixture dated in the future that should be past (latest: offers and priorities on 2026-12-28), rounds still ahead (Kestrel 2027-01-06, Northwind 2027-01-14), offers with days left, the plan (from 2026-12-21) in progress, and the behind-schedule shots still behind.
- **FR-006**: The fixed clock MUST only take effect when the server runs with the fake AI provider (test mode), and the server MUST log that it is active; otherwise the server MUST ignore it and log a warning.
- **FR-007**: An unreadable fixed-clock value MUST stop the server with a clear message.
- **FR-008**: E2E journeys keep the real clock; hard-coded dates in them that would expire MUST move far ahead (for example the offers journey's decide-by dates to 2099) so the journey reads the same.
- **FR-009**: The flake hunt MUST run the full unit-test suite repeatedly (plain, shuffled, under extra load) and with the clock moved forward, fix every failure or date dependence it finds, and record what ran, what failed and what was fixed in `docs/decisions.md`.
- **FR-010**: Every screenshot test MUST use the fixed browser clock; a unit test MUST fail if a screenshot test file bypasses it.
- **FR-011**: The D-407 date move (Kestrel's recruiter screen on 2027-01-06) stays.

### Key Entities

- **Screenshot instant**: one fixed date-time and time zone, defined once for the screenshot run and given to both the server (as a setting) and the browser.

## Success Criteria *(mandatory)*

- **SC-001**: Two consecutive screenshot runs pass with no capture failures, and both Today shots show the same date line.
- **SC-002**: The screenshot run still passes when the real date is moved months ahead (simulated), because no capture depends on the real date.
- **SC-003**: At least 6 consecutive full unit-test runs (including shuffled and loaded runs) pass with zero failures.
- **SC-004**: `npm run test:all` passes with zero skipped tests in under 300 s.
- **SC-005**: Normal app starts are unaffected: with the fixed-clock setting absent, or present with a real provider, the server uses the real date.

## Assumptions

- The screenshot instant is Wednesday 2026-12-30, 09:00 in America/New_York: the day the M8 gate screenshots were taken and approved, after every fixture's past date and before every future round and deadline. See the clarifications.
- Gate screenshots are regenerated by the orchestrator at the gate; this feature only proves the run is stable and then deletes `docs/milestones/M9/`.
- The E2E journeys keep the real clock (they create most of their data "now"); only hard-coded dates that would expire are changed.
