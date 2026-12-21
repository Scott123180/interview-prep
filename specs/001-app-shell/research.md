# Research: App shell (001)

Versions were checked with `npm view` on 2026-12-19.

## R1. Package versions

- **Decision**: React 19.3, react-router 8.5 (library mode), Vite 8.4 with @vitejs/plugin-react
  6.3, Hono 5.0 on @hono/node-server 2.1, zod 4.6, yaml 2.9, Vitest 5.1 (jsdom 31 for the web
  project), Playwright 1.66 with @axe-core/playwright 4.14, ESLint 10 with typescript-eslint 8.76
  and eslint-plugin-react-hooks 7, tsx 4 for running the server, concurrently 10 for `dev`.
- **TypeScript 6.0.x, not 7.x**: typescript-eslint 8.76 declares `typescript >=4.8.4 <6.1.0`.
  TypeScript 7 (the native compiler) would break lint installs. 6.0 keeps strict mode and the
  same language. Revisit when typescript-eslint supports 7. Logged as D-014.
- **Alternatives**: eslint-plugin-jsx-a11y was rejected because its peer range stops at ESLint
  9; accessibility is checked with axe in E2E instead (stronger: it checks the rendered page,
  including contrast).

## R2. Module format and running TypeScript

- **Decision**: all workspaces are ESM (`"type": "module"`), `moduleResolution: "bundler"`,
  `module: "preserve"`, `noEmit`. `packages/shared` exports its TypeScript source directly
  (`exports: "./src/index.ts"`), so there is no build step. Vite compiles the web app; `tsx` runs
  the server in dev and E2E.
- **Rationale**: no build step means nothing stale, and fast startup in E2E.
- **Alternatives**: `tsc -b` with project references (more config, emitted files); NodeNext
  resolution (requires `.js` suffixes in imports for no benefit here).

## R3. Test layout and speed

- **Decision**: one root `vitest.config.ts` with three projects: `shared` (node), `server`
  (node), `web` (jsdom). Server routes are tested with `app.request()`; no ports. File-system
  tests use a per-test `mkdtemp` folder. One Playwright config runs E2E headless, fully
  parallel, with two `webServer` entries (server via tsx, web via Vite dev server) on dedicated
  ports (4417 and 5273), so a running `npm run dev` (4317 and 5173) never collides.
- **Temp library**: `playwright.config.ts` creates one temp folder per run (guarded by an
  environment variable so worker processes reuse it), writes a config file pointing the library
  at `<tmp>/library`, and passes `INTERVIEW_PREP_CONFIG` and `AI_PROVIDER=fake` to the server.
- **Zero skipped tests**: `test:all` writes Vitest and Playwright JSON reports and fails when
  either reports a skipped or pending test. `forbidOnly` and `allowOnly: false` stop `.only`.
- **Budget**: `scripts/test-all.mjs` times each step and the total, prints them, and exits
  non-zero at 300 s or more.

## R4. Targeted runs

- **Decision**: `test:changed` = `vitest run --changed` (uncommitted changes; pass a ref after
  `--` to compare with a branch). `test:related` = `vitest related --run <files>`. A single
  screen's E2E runs with `npm run test:e2e -- e2e/<screen>.spec.ts`.

## R5. Headless guarantees

- **Decision**: `headless: true` in both Playwright configs, no `--headed`, `--ui` or `--debug`
  in any script, and an ESLint `no-restricted-properties` rule that rejects `bringToFront`.

## R6. Screenshots

- **Decision**: `npm run screenshots -- M1` (or `MILESTONE=M1`) runs `scripts/screenshots.mjs`,
  which sets `MILESTONE` and runs Playwright with `playwright.screenshots.config.ts` (its own
  ports 4418/5274, the same temp-library setup). One spec visits each destination at 1280x800,
  light scheme, and writes `docs/milestones/<M>/NN-<id>.png`. A missing or malformed milestone
  name (not `M<digits>`) is an error.

## R7. Routing

- **Decision**: react-router in declarative library mode (`BrowserRouter`, `Routes`,
  `NavLink`). `NavLink` sets `aria-current="page"`. Destinations are one data array; sub-screen
  paths are listed per destination (`covers`) so later features only add a route and the parent
  stays highlighted.
- **Alternatives**: a hand-written router (fewer deps, but re-implements history and active
  links); hash routing (rejected in D-011).

## R8. Config file handling

- **Decision**: the server resolves the config path per request from
  `INTERVIEW_PREP_CONFIG`, else `$XDG_CONFIG_HOME/interview-prep/config.yaml`, else
  `~/.config/interview-prep/config.yaml`. It parses with `yaml`, validates with a zod loose
  object (unknown fields kept), and writes atomically (temp file plus rename). A file that is not
  valid YAML is never overwritten: saving reports `config_invalid` naming the file, so the user
  fixes or deletes it (no silent loss of their edits). A file with a wrong-typed `library` field
  is reported the same way on read, and the default is used.

## R9. Visual design

- **Decision**: CSS custom properties in `apps/web/src/styles/tokens.css`, using `light-dark()`
  with `color-scheme: light dark`. System font stack (no web-font download: the app is local and
  must work offline). Calm palette: warm off-white and near-black surfaces, one blue accent, and
  semantic success, warning and danger. Documented in `docs/design-system.md`.
