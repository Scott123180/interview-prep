# Tasks: Trends

**Input**: Design documents from `specs/022-trends/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

TDD (constitution II): in every phase the test tasks come first and must fail before the code
that makes them pass. E2E is one headless Playwright spec.

## Phase 1: Setup

- [X] T001 Confirm the branch `022-trends` and a green baseline of the files touched: `npx vitest run apps/server/src/plan/readiness.test.ts apps/web/src/history/HistoryScreen.test.tsx apps/web/src/ui/ReadinessLabel.test.tsx`

## Phase 2: Foundational (blocking)

- [X] T002 [P] Write tests for `changeOf` (null when either side is null; steady under the threshold with float tolerance; up and down) in packages/shared/src/change.test.ts
- [X] T003 [P] Write schema tests for `TrendsViewSchema` (data-model.md TrendsView, TypeTrend, ItemTrend, DeliveryTrend) and for `ReadinessViewSchema` parsing rows with and without `previous`/`trend` in packages/shared/src/trendsApi.test.ts
- [X] T004 Implement `CHANGE_DIRECTIONS`, `changeOf`, `SCORE_STEADY` (0.2), `FILLERS_STEADY` (0.5), `PACE_STEADY` (10) in packages/shared/src/change.ts and export from packages/shared/src/index.ts
- [X] T005 Add optional nullable `previous` and `trend` to `ReadinessViewSchema` (data-model.md ReadinessView.previous, ReadinessView.trend) in packages/shared/src/planApi.ts
- [X] T006 Implement `TrendsViewSchema` and parts, `TREND_WINDOW_DAYS` (30) and `ANSWER_TARGET_TEXT` ("target 2–3 min") in packages/shared/src/trendsApi.ts and export from packages/shared/src/index.ts
- [X] T007 Write a facts test asserting a session's `delivery` list is carried as metrics (and `[]` for typed sessions) in apps/server/src/history/facts.test.ts
- [X] T008 Add `delivery: DeliveryMetrics[]` to `SessionFact` (data-model.md SessionFact.delivery) in apps/server/src/history/facts.ts and update the fact builders in apps/server/src/plan/testing.ts, apps/server/src/stories/service.test.ts and any other `SessionFact` builders

**Checkpoint**: shared rule, schemas and facts ready.

## Phase 3: User Story 1 - Average score by type (P1) MVP

**Goal**: Trends tab shows per-type averages over the last 30 days with foundation readiness labels.
**Independent test**: graded sessions of two types inside the window and one older → two rows, right means and counts.

- [X] T009 [P] [US1] Write `trendsOf` tests for windows (today − 30 inclusive, future and older days excluded, active sessions excluded), type rows (mean of session scores one decimal, count, taxonomy order then unknown ids by id, name fallback to id) and the foundation readiness row match (round null, category) in apps/server/src/trends/compute.test.ts
- [X] T010 [P] [US1] Write a route test for `GET /api/trends` (library with graded sessions → types; no library → `library: false` and empty parts; the library folder holds the same files after the request (FR-015)) in apps/server/src/routes/trends.test.ts
- [X] T011 [P] [US1] Write TrendsPanel tests: type rows with value, "from N sessions", bar `aria-hidden`, readiness label when present; empty state with Practice link; no-library state; loading and error in apps/web/src/history/TrendsPanel.test.tsx
- [X] T012 [US1] Implement `windowsOf` and `typeTrends` in apps/server/src/trends/compute.ts (data-model.md TypeTrend.type, TypeTrend.name, TypeTrend.mean, TypeTrend.sessions, TypeTrend.readiness, TrendsView.today, TrendsView.from, TrendsView.types)
- [X] T013 [US1] Implement `createTrendsService({ content, history, plans })` (data-model.md TrendsView.library) in apps/server/src/trends/service.ts and the public apps/server/src/trends/index.ts
- [X] T014 [US1] Add apps/server/src/routes/trends.ts (`GET /trends`) and wire the service in apps/server/src/app.ts
- [X] T015 [US1] Add `getTrends` in apps/web/src/history/api.ts and implement the type card and the panel states in apps/web/src/history/TrendsPanel.tsx
- [X] T016 [US1] Replace the placeholder with `TrendsPanel` in apps/web/src/history/HistoryScreen.tsx and update apps/web/src/history/HistoryScreen.test.tsx
- [X] T017 [US1] Add Trends styles (bars, two-column grid, three tiles, one column under 720 px) in apps/web/src/styles/base.css

## Phase 4: User Story 2 - Weakest rubric items (P1)

**Goal**: the three lowest rubric items with change text.
**Independent test**: graded sessions in both windows → three lowest items in order with "↑ from", "↓ from", "flat" or none.

- [X] T018 [P] [US2] Write `weakestItems` tests (pooled by id across sessions, name from newest, lowest first, ties by name, at most 3, previous from the earlier window, change with threshold 0.2, none without earlier) in apps/server/src/trends/compute.test.ts
- [X] T019 [P] [US2] Write `scoreChangeText` tests ("↑ from 1.9", "↓ from 3.1", "flat", "") in apps/web/src/history/trendText.test.ts and weakest card tests (list, empty text) in apps/web/src/history/TrendsPanel.test.tsx
- [X] T020 [US2] Implement `weakestItems` (data-model.md ItemTrend.id, ItemTrend.name, ItemTrend.mean, ItemTrend.previous, ItemTrend.change, TrendsView.weakest) in apps/server/src/trends/compute.ts
- [X] T021 [US2] Implement `scoreChangeText` in apps/web/src/history/trendText.ts and the weakest card in apps/web/src/history/TrendsPanel.tsx

## Phase 5: User Story 3 - Delivery trends (P2)

**Goal**: fillers per minute, average answer length, speaking pace tiles.
**Independent test**: voice answers in both windows → right values and change texts; none → empty text.

- [X] T022 [P] [US3] Write `deliveryTrend` tests (sums over answers via `summarizeDelivery`, average seconds rounded, null without entries, null rates when total seconds is 0, earlier window values, fillers threshold 0.5, pace threshold 10) in apps/server/src/trends/compute.test.ts
- [X] T023 [P] [US3] Write `rateChangeText` and `minutesText` tests ("down from 6.8", "up from 3.0", "steady", "3:40", "0:05") in apps/web/src/history/trendText.test.ts and delivery tile tests (values, "—" for null, "target 2–3 min", empty text with Practice link) in apps/web/src/history/TrendsPanel.test.tsx
- [X] T024 [US3] Implement `deliveryTrend` (data-model.md DeliveryTrend.answers, DeliveryTrend.averageSeconds, DeliveryTrend.fillersPerMinute, DeliveryTrend.previousFillersPerMinute, DeliveryTrend.fillersChange, DeliveryTrend.wpm, DeliveryTrend.previousWpm, DeliveryTrend.paceChange, TrendsView.delivery) and the full `trendsOf` in apps/server/src/trends/compute.ts
- [X] T025 [US3] Implement `rateChangeText`, `minutesText` in apps/web/src/history/trendText.ts and the delivery tiles in apps/web/src/history/TrendsPanel.tsx

## Phase 6: User Story 4 - Readiness trend (P2)

**Goal**: readiness rows carry the earlier mean and trend; the number text shows it everywhere.
**Independent test**: six graded sessions for a target → previous and trend; three or fewer → none; labels unchanged.

- [X] T026 [P] [US4] Write readiness tests (previous = mean of sessions 4-6 newest first, one decimal; up/down/steady at 0.2; null with ≤ 3 sessions; label unchanged; round preference also applies to the earlier sessions) in apps/server/src/plan/readiness.test.ts and update its exact-object expectations
- [X] T027 [P] [US4] Write `readinessNumber` tests for ", up from 2.9", ", down from 3.6", ", steady" and no trend in apps/web/src/ui/ReadinessLabel.test.tsx
- [X] T028 [US4] Extend `readinessOf` with `previous` and `trend` (data-model.md ReadinessView.previous, ReadinessView.trend) in apps/server/src/plan/readiness.ts
- [X] T029 [US4] Append the trend to `readinessNumber` in apps/web/src/ui/ReadinessLabel.tsx

## Phase 7: Polish & Cross-Cutting

- [X] T030 Write the headless journey (writes a graded session dated now with a rubric item scored 1 and two delivery entries, opens History › Trends, checks the three parts, axe, 360 px without horizontal scroll) in e2e/trends.spec.ts
- [X] T031 [P] Add a History Trends capture to scripts/screenshots.mjs if the script lists screens by tab
- [X] T032 [P] Document feature 022 in docs/architecture.md (Trends module, facts delivery, readiness trend)
- [X] T033 Run `npm run test:all` (green, zero skipped, < 300 s) and record the duration

## Dependencies

- Phase 2 blocks all stories. US1 creates the module, route and panel that US2 and US3 extend
  (same files: sequential). US4 depends only on Phase 2 (T004, T005) and can run in parallel with
  US1-US3.
- Polish after all stories.

## Parallel examples

- Phase 2: T002, T003 together; then T004-T006; T007 with T002.
- US1: T009, T010, T011 together.
- US4 (T026-T029) alongside US1-US3.

## Implementation strategy

MVP is US1 (type averages on the tab). Then US2 and US3 complete the wireframe's tab, and US4 adds
the readiness trend. Each phase ends with `npm run test:changed`.

## Phase 8: Convergence

- [X] T034 Test that the trends service passes the plan view's day and readiness rows to the type rows (a foundation target for a type shows on its row; no plan gives none) in apps/server/src/trends/service.test.ts per FR-005 (partial)
