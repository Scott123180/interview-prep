# Implementation Plan: App shell

**Branch**: `001-app-shell` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

## Summary

Create the npm-workspace skeleton from `docs/architecture.md` (apps/web, apps/server,
packages/shared), a routed React shell with the ten wireframe destinations (nine placeholders
plus Settings with the Library section), a Hono API with health and library-setting routes
backed by a small YAML config file, a token-based light/dark design system, and the test
tooling that every later feature relies on: targeted Vitest runs, headless parallel Playwright,
a timed `test:all` with a 300 s budget and zero-skip check, and headless screenshots.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+ (25 on the dev machine), ESM

**Primary Dependencies**: React 19.3, react-router 8.5, Vite 8.4, Hono 5.0 +
@hono/node-server 2.1, zod 4.6, yaml 2.9

**Storage**: one YAML file (`config.yaml`, see data-model.md); the library folder on disk

**Testing**: Vitest 5.1 projects (shared, server: node; web: jsdom + Testing Library),
Playwright 1.66 headless + @axe-core/playwright

**Target Platform**: local machine; server on 127.0.0.1; evergreen Chromium/Firefox

**Project Type**: web application (npm workspaces)

**Performance Goals**: `test:all` under 60 s for this feature (budget 300 s); app start under
10 s; save feedback under 1 s

**Constraints**: no network beyond loopback, no visible browser windows, no ports in unit
tests, files are the source of truth

**Scale/Scope**: 10 destinations, 3 API routes, ~30 tests

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | Spec, clarify (D-010–D-013), plan, tasks before code | Pass |
| II. TDD, targeted, fast | Tests first per task; `test:changed`/`test:related`; `test:all` timed with 300 s budget and zero-skip check; no sleeps; parallel | Pass |
| III. Headless E2E | `headless: true`, no headed/UI/debug scripts, lint rule against `bringToFront`, real server + web with fake AI and temp library | Pass |
| IV. Files are truth | Config is YAML, validated with zod, errors name file and field; never overwritten when unparseable | Pass |
| V. AI behind interfaces | No AI in this feature; `AI_PROVIDER=fake` passed in E2E only | Pass (n/a) |
| VI. Suggestions, not silent changes | No inferences in this feature | Pass (n/a) |
| VII. Simple, accessible UI | One primary action per screen (Save on Settings), skip link, landmarks, focus ring, 360 px menu, axe checks in E2E for both themes | Pass |
| VIII. Small, modular, typed | Strict TS; web split into `shell/` and `settings/` modules with index exports; server split into `config/`, `library/`, `routes/`; functions ≤ 30 lines | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-app-shell/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
package.json                 workspaces, all npm scripts
tsconfig.base.json           strict shared compiler options
tsconfig.json                root files: configs, e2e/, scripts/
eslint.config.js             flat config, TS + react-hooks, bringToFront ban
vitest.config.ts             projects: shared, server, web
playwright.config.ts         E2E: headless, parallel, two webServers, temp library
playwright.screenshots.config.ts
e2e/
├── support/servers.ts       webServer + temp library helper (shared by both configs)
├── navigation.spec.ts       nav journey, deep link, 404, 360 px menu, skip link
├── settings.spec.ts         library journey: shows, saves, persists, error
├── a11y.spec.ts             axe on every destination, light and dark
└── screenshots/capture.screenshot.ts
scripts/
├── test-all.mjs             timed steps, zero-skip check, 300 s budget
└── screenshots.mjs          milestone arg → Playwright screenshots config
packages/shared/src/
├── api.ts                   zod: Health, LibrarySetting, UpdateLibraryRequest, ApiError
└── index.ts
apps/server/src/
├── app.ts                   createApp({ env, homeDir }) → Hono
├── index.ts                 serve on 127.0.0.1:PORT
├── errors.ts                ApiError helper
├── config/appConfig.ts      resolve path, read (validate), write (atomic, keeps unknown keys)
├── library/libraryPath.ts   expandHome, validate, ensureFolder
└── routes/{health,library}.ts
apps/web/
├── index.html  vite.config.ts
└── src/
    ├── main.tsx  App.tsx
    ├── styles/{tokens,base}.css
    ├── shell/               index.ts, destinations.ts, AppLayout.tsx, NavMenu.tsx,
    │                        PlaceholderScreen.tsx, NotFound.tsx, useDocumentTitle.ts
    └── settings/            index.ts, SettingsScreen.tsx, LibrarySection.tsx, libraryApi.ts
docs/design-system.md
```

Tests sit next to the code as `*.test.ts(x)`.

**Structure Decision**: the architecture's workspace layout, unchanged. `content/`, `prompts/`
and `config/ai.yaml` are not created yet; their owning features add them.

## Key design points

- **Config path per request.** `createApp` receives `env` and `homeDir` so tests inject a temp
  config path; the routes read the config on each request (the file is tiny), so a hand edit is
  picked up without a restart and without a watcher.
- **Ports.** dev: server 4317, web 5173 (Vite proxies `/api` to `API_PORT`). E2E: 4417/5273.
  Screenshots: 4418/5274. `reuseExistingServer: false` so tests never hit a dev server.
- **Settings save flow.** Validate → mkdir -p → check writable → write config → respond with the
  new setting. The config is written only after the folder is ready, so a failure changes
  nothing.
- **test:all.** Steps: typecheck and lint run concurrently, then Vitest (JSON report), then
  Playwright (JSON report). Prints per-step and total seconds; fails on any failure, any skipped
  test, or total ≥ 300 s.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| TypeScript 6.0 instead of the latest 7.x (D-014) | typescript-eslint supports TS < 6.1 only | Dropping typed lint rules or the TS lint parser removes lint value |
| App config outside the repo (`~/.config/...`, D-010) while `config/ai.yaml` (feature 005) is in the repo | The library path is personal and says where the library is | A repo file would put personal paths in git |
