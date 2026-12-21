---
description: "Tasks for 001-app-shell"
---

# Tasks: App shell

**Input**: `specs/001-app-shell/` (plan.md, spec.md, research.md, data-model.md, contracts/)

**Tests**: Required (constitution II, TDD). In each phase the test tasks come first and must fail
before the implementation tasks that follow. E2E tasks are headless Playwright specs.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 navigation, US2 library folder, US3 test tooling, US4 design system

---

## Phase 1: Setup

**Purpose**: workspaces, compilers, linters and runners exist and run (green on an empty suite).

- [X] T001 Create root `package.json` (private, `"type": "module"`, workspaces `apps/*`, `packages/*`, engines node >=22, all scripts from plan.md) and the three workspace `package.json` files: `apps/web/package.json`, `apps/server/package.json`, `packages/shared/package.json` (shared exports `./src/index.ts`)
- [X] T002 Install dependencies at the versions in research.md R1 (TypeScript ~6.0) and commit `package-lock.json`; run `npx playwright install chromium`
- [X] T003 [P] Create `tsconfig.base.json` (strict, ESM, `moduleResolution: bundler`, `module: preserve`, `noEmit`), root `tsconfig.json` (configs, `e2e/`, `scripts/`) and per-workspace `tsconfig.json` files in `apps/web/`, `apps/server/`, `packages/shared/`
- [X] T004 [P] Create `eslint.config.js` (flat: @eslint/js, typescript-eslint recommended, react-hooks, `no-restricted-properties` banning `bringToFront`; ignores dist, reports, `docs/wireframes`)
- [X] T005 [P] Create `vitest.config.ts` with projects `shared` (node), `server` (node), `web` (jsdom, setup file `apps/web/src/test/setup.ts` with jest-dom matchers and cleanup), `allowOnly: false`
- [X] T006 [P] Update `.gitignore` for `reports/`, `*.tsbuildinfo`, Playwright output

---

## Phase 2: Foundational

**Purpose**: shared API schemas, a bootable server and a bootable web app. Blocks all stories.

- [X] T007 [P] Write failing tests for the API schemas (Health, LibrarySetting, UpdateLibraryRequest, ApiError per contracts/api.md and data-model.md `LibrarySetting.*`) in `packages/shared/src/api.test.ts`
- [X] T008 [P] Write failing tests for `GET /api/health` (200, status ok, version) and unknown `/api/*` → 404 `not_found` ApiError, via `app.request`, in `apps/server/src/routes/health.test.ts`
- [X] T009 Implement the schemas in `packages/shared/src/api.ts` (data-model.md `LibrarySetting.path`, `LibrarySetting.resolvedPath`, `LibrarySetting.exists`, `LibrarySetting.isDefault`, `LibrarySetting.configFile`, `LibrarySetting.configError`; ApiError per contracts/api.md) and export them from `packages/shared/src/index.ts`
- [X] T010 Implement `createApp({ env, homeDir })` in `apps/server/src/app.ts`, the ApiError helper in `apps/server/src/errors.ts`, the health route in `apps/server/src/routes/health.ts`, and `apps/server/src/index.ts` (serve on 127.0.0.1, `PORT` default 4317)
- [X] T011 Create the Vite app: `apps/web/index.html`, `apps/web/vite.config.ts` (React plugin, `/api` proxy to `API_PORT`, port from `WEB_PORT`, `strictPort`), `apps/web/src/main.tsx`, and empty `apps/web/src/styles/tokens.css` and `apps/web/src/styles/base.css`

**Checkpoint**: `npm test`, `npm run typecheck` and `npm run lint` pass; `npm run dev` serves a blank page and `/api/health`.

---

## Phase 3: User Story 1 - Launch the app and move between screens (P1) MVP

**Goal**: the ten destinations, placeholders, not-found, 360 px menu, skip link.

**Independent test**: `npm run test:e2e -- e2e/navigation.spec.ts`.

- [X] T012 [P] [US1] Write failing unit tests for the destination list (ten entries in wireframe order, Settings last and `bottom`, milestones per FR-004, unique ids and `/<id>` paths; data-model.md `Destination.id`, `Destination.path`, `Destination.milestone`, `Destination.bottom`, `Destination.covers`) and for `findDestination(pathname)` matching sub-screen paths, in `apps/web/src/shell/destinations.test.ts`
- [X] T013 [P] [US1] Write failing component tests for the shell in `apps/web/src/shell/AppLayout.test.tsx`: nav named "App" lists ten links in order; current link has `aria-current="page"`; `/` redirects to Today; placeholder shows h1, purpose and "Coming in Mx"; unknown path shows "Page not found" with "Go to Today"; "Menu" button toggles `aria-expanded` and closes after a link is chosen; skip link targets `#main`; document title is `<Label> · Interview Prep`
- [X] T014 [P] [US1] Write the failing E2E journey in `e2e/navigation.spec.ts`: open `/` → Today current; click every nav item → heading and current state; deep link `/history` after reload; unknown path → not found → back to Today; at 360x740 the Menu opens, lists ten items, picking one navigates and closes it, and the page has no horizontal scroll; first Tab focuses "Skip to content"
- [X] T015 [US1] Implement `apps/web/src/shell/destinations.ts` (data-model.md `Destination.id`, `Destination.label`, `Destination.path`, `Destination.purpose`, `Destination.milestone`, `Destination.covers`, `Destination.bottom`; purposes from the wireframe README) and `findDestination`
- [X] T016 [US1] Implement `apps/web/src/shell/useDocumentTitle.ts`, `apps/web/src/shell/PlaceholderScreen.tsx` and `apps/web/src/shell/NotFound.tsx`
- [X] T017 [US1] Implement `apps/web/src/shell/NavMenu.tsx` (NavLink list, Settings separated at the bottom, Menu toggle under 768 px) and `apps/web/src/shell/AppLayout.tsx` (skip link, header with app name, nav, `main#main`, Outlet), export from `apps/web/src/shell/index.ts`
- [X] T018 [US1] Implement routes in `apps/web/src/App.tsx` (`/` → `/today`, a route per destination, Settings route renders a stub until US2, `*` → NotFound) and layout styles in `apps/web/src/styles/base.css`
- [X] T019 [US1] Create `e2e/support/servers.ts` (temp folder and seeded config once per run, two `webServer` entries for given ports, `AI_PROVIDER=fake`, `INTERVIEW_PREP_CONFIG`) and `playwright.config.ts` (headless, fullyParallel, forbidOnly, chromium, ports 4417/5273, `reuseExistingServer: false`, testIgnore screenshots)

**Checkpoint**: US1 E2E and unit tests green.

---

## Phase 4: User Story 3 - Trustworthy, fast, quiet test tooling (P1)

**Goal**: `test:all` with timing, budget and zero-skip check; screenshots per milestone.

**Independent test**: `npm run test:all` prints durations and exits 0; `npm run screenshots -- M1` writes ten PNGs with no window.

- [X] T020 [P] [US3] Write failing unit tests for the pure helpers of the full-check runner (`countSkipped` for Vitest and Playwright JSON reports, `budgetVerdict(totalMs)` at 299 999 ms pass and 300 000 ms fail, `formatDuration`) in `scripts/lib/test-all-lib.test.ts`, and for `parseMilestone` (arg or env, `M<digits>` only) in `scripts/lib/screenshots-lib.test.ts`; add a `scripts` Vitest project (node)
- [X] T021 [US3] Implement `scripts/lib/test-all-lib.ts` and `scripts/test-all.mjs` (typecheck and lint concurrently, then Vitest with JSON report to `reports/vitest.json`, then Playwright with JSON report to `reports/playwright.json`; per-step and total seconds; non-zero on failure, skip, or ≥ 300 s)
- [X] T022 [US3] Implement `scripts/lib/screenshots-lib.ts`, `scripts/screenshots.mjs`, `playwright.screenshots.config.ts` (headless, ports 4418/5274, 1280x800, light) and `e2e/screenshots/capture.screenshot.ts` (one PNG per destination to `docs/milestones/<M>/NN-<id>.png`)
- [X] T023 [US3] Wire scripts in root `package.json`: `dev` (concurrently server + web), `test`, `test:changed` (`vitest run --changed`), `test:related` (`vitest related --run`), `test:e2e` (`playwright test`), `test:all`, `test:coverage` (`vitest run --coverage`, v8, not part of `test:all`), `screenshots`, `lint`, `typecheck`; confirm no script contains `--headed`, `--ui` or `--debug`

**Checkpoint**: `npm run test:all` green with duration printed.

---

## Phase 5: User Story 2 - Choose where the library lives (P2)

**Goal**: Library section saves a validated folder to the YAML config and creates the folder.

**Independent test**: `npm run test:e2e -- e2e/settings.spec.ts`.

- [X] T024 [P] [US2] Write failing unit tests for `apps/server/src/config/appConfig.ts` in `apps/server/src/config/appConfig.test.ts`: config path resolution (env override, `XDG_CONFIG_HOME`, `~/.config` fallback); missing file → default; valid file; YAML syntax error → `invalid` state with file and message; wrong-typed `library` → error naming file and field `library` (data-model.md `AppConfig.library`); write keeps unknown keys (data-model.md `AppConfig` other keys), creates the parent folder, and is atomic
- [X] T025 [P] [US2] Write failing unit tests for `apps/server/src/library/libraryPath.ts` in `apps/server/src/library/libraryPath.test.ts`: trims; `~` and `~/x` expand; validation order and codes per data-model.md "Validation of a new library path" (`required`, `not_absolute`, `not_a_directory`, `not_writable`, `cannot_create`); creates missing parents; existing folder is accepted
- [X] T026 [P] [US2] Write failing route tests in `apps/server/src/routes/library.test.ts` via `app.request`: GET default (`isDefault`, `exists`, `configFile`; data-model.md `LibrarySetting.*`); GET after save; GET with invalid config → default plus `configError`; PUT valid → 200, folder exists, config written; PUT invalid body → 400 `invalid_request`; PUT relative → 400 `not_absolute` and config unchanged; PUT on a file → 400 `not_a_directory`; PUT when config YAML is broken → 409 `config_invalid` and file untouched; PUT under a read-only parent → 422 `not_writable`
- [X] T027 [P] [US2] Write failing component tests in `apps/web/src/settings/LibrarySection.test.tsx` (fetch stubbed): shows loading then the path; shows config file location; Save disabled while saving; success announces "Saved" in the status region; server error shows message, sets `aria-invalid` and `aria-describedby`; network failure shows "The app server is not responding"; `configError` is shown; no AI provider, voice, privacy, export or re-scan controls (FR-015)
- [X] T028 [P] [US2] Write the failing E2E journey in `e2e/settings.spec.ts`: open Settings from the nav; Library folder shows the seeded temp path; enter a new path under the temp folder, Save → "Saved", folder exists on disk, reload keeps it; enter `relative/path` → error and field invalid
- [X] T029 [US2] Implement `apps/server/src/config/appConfig.ts` (data-model.md `AppConfig.library`, unknown `AppConfig` keys preserved, location and states per data-model.md AppConfig)
- [X] T030 [US2] Implement `apps/server/src/library/libraryPath.ts` (data-model.md "Validation of a new library path")
- [X] T031 [US2] Implement `apps/server/src/routes/library.ts` returning data-model.md `LibrarySetting.path`, `LibrarySetting.resolvedPath`, `LibrarySetting.exists`, `LibrarySetting.isDefault`, `LibrarySetting.configFile`, `LibrarySetting.configError`, with status codes per contracts/api.md, and mount it in `apps/server/src/app.ts`
- [X] T032 [US2] Implement `apps/web/src/settings/libraryApi.ts` (fetch + zod parse, typed errors), `apps/web/src/settings/LibrarySection.tsx`, `apps/web/src/settings/SettingsScreen.tsx`, `apps/web/src/settings/index.ts`; route `/settings` to it in `apps/web/src/App.tsx`

**Checkpoint**: US2 unit, route and E2E tests green.

---

## Phase 6: User Story 4 - Calm, readable visual design (P3)

**Goal**: tokens in light and dark, documented, AA contrast.

**Independent test**: `npm run test:e2e -- e2e/a11y.spec.ts`.

- [X] T033 [P] [US4] Write the failing E2E accessibility check in `e2e/a11y.spec.ts`: for light and dark color schemes, every destination and the not-found page have no serious or critical axe violations (includes contrast), and the focused nav link has a visible outline
- [X] T034 [US4] Implement the tokens (color, type, space, radius, shadow, focus; `light-dark()`) in `apps/web/src/styles/tokens.css` and use only tokens in `apps/web/src/styles/base.css`
- [X] T035 [US4] Write `docs/design-system.md`: each token with light and dark value and use, layout rules (nav width, 768 px breakpoint, 360 px), focus and motion rules, how to add a token

---

## Phase 7: Polish

- [X] T036 [P] Add a short "Develop" section to `README.md` (create it) pointing at quickstart commands and the test rules
- [X] T037 Run `npm run test:all`; confirm green, zero skipped, duration recorded; profile if over 60 s
- [X] T038 Run quickstart.md steps manually (headless curl for the API) and fix any gap

---

## Dependencies

- Phase 1 → Phase 2 → US1 → US3 (needs the E2E config from T019) → US2 → US4 → Polish.
- US2 server tasks (T024–T026, T029–T031) depend only on Phase 2 and could run alongside US1.
- Within each phase, test tasks precede their implementation tasks.

## Parallel examples

- Phase 1: T003, T004, T005, T006 together after T002.
- US1: T012, T013, T014 together; then T015 → T016 → T017 → T018.
- US2: T024, T025, T026, T027, T028 together; then T029 and T030 in parallel, then T031, T032.

## Implementation strategy

MVP is Phase 1 + 2 + US1: the app launches and every screen is reachable. US3 then locks in the
quality gates before more code lands; US2 adds the first real setting; US4 finishes the look and
its documentation.

---

## Phase 8: Convergence

- [X] T039 Log in `docs/decisions.md` that `scripts/test-all.mjs` runs typecheck, lint, Vitest and Playwright concurrently with buffered output, instead of the staged order in plan.md, per plan: key design points (contradicts)
