# Interview Prep

A local-first, coach-led interview practice app for engineering managers and individual
contributors. Everything you create is plain Markdown and YAML in your library folder
(default `~/InterviewPrep`).

Start with `CLAUDE.md`, `.specify/memory/constitution.md` and `docs/roadmap.md`.

## Develop

Requires Node 22.18 or later, and Podman (rootless) or Docker to run coding problems.

```bash
npm install
npx playwright install chromium   # once, for headless E2E
npm run coding:images             # once, about 1.3 GB: one container image per coding language
npm run dev                       # API on 127.0.0.1:4317, app on http://127.0.0.1:5173
```

The app's own settings live in `~/.config/interview-prep/config.yaml` (or
`$INTERVIEW_PREP_CONFIG`).

## Test (constitution II and III)

| Command | Use |
|---------|-----|
| `npm run test:changed` | While working: Vitest for uncommitted changes (`-- <ref>` compares with a branch) |
| `npm run test:related -- <files>` | Vitest for tests related to specific files |
| `npm test` | All unit and integration tests |
| `npm run test:e2e` | Headless Playwright; one screen: `npm run test:e2e -- e2e/settings.spec.ts` |
| `npm run test:all` | Typecheck, lint, Vitest and E2E in parallel; prints durations; fails on any skip or at 300 s |
| `npm run test:coverage` | Vitest with v8 coverage |
| `npm run coding:images` | Pull or build the coding languages' container images (also in Settings › Code runner); the runner tests need them |
| `npm run coding:verify` | After changing coding problems: every problem's reference solution against all its tests, and every language's starter against the examples, in containers (`-- --only id,id --languages python,go`) |
| `npm run smoke:ai` | Opt-in live check: one tiny real call per AI job through `claude`/`agy` (not in `test:all`) |
| `npm run screenshots -- M1` | Headless screenshots of every nav screen into `docs/milestones/M1/` |
| `npm run lint`, `npm run typecheck` | Must be clean before every commit |

Playwright is always headless: no script uses headed, UI or debug mode, and nothing takes focus.
E2E starts its own server (fake AI provider, temporary library) on ports 4417 and 5273, so it
never touches a running `npm run dev`.

## Content

Built-in questions, the taxonomy and the level scale live in `content/`. Your own files go in the
library folder with the same layout, for example
`~/InterviewPrep/questions/behavioral/conflict/my-question.md`:

```markdown
---
category: behavioral
subcategory: conflict
tracks: [em, ic]
signals:
  - Disagreed with data, then committed
follow_ups:
  - Who turned out to be right?
---
Tell me about a time you disagreed with your manager.
```

The app picks up edits within a second. Files with mistakes are listed at `/api/content/issues`
with the file and the field. The full format is in `specs/002-content-library/contracts/files.md`.

## Layout

`apps/web` (Vite + React), `apps/server` (Hono, 127.0.0.1 only), `packages/shared` (zod
schemas), `e2e/` (Playwright), `scripts/` (test runners). Design tokens: `docs/design-system.md`.
