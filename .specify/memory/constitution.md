<!--
Sync Impact Report
- Version change: 1.0.0 → 1.1.0 (MINOR: Principle V expanded to two LLM providers)
- Modified principles: V. AI Behind Provider Interfaces, Configured per Job. It now names
  Gemini through the Antigravity CLI (`agy -p`) as a second provider, selectable per job.
- Added sections: none · Removed sections: none
- Templates: no edits needed (read at runtime)
- Follow-up TODOs: none
-->

# Interview Prep Constitution

Interview Prep is a local-first, coach-led interview practice app for engineering managers and
individual contributors. UX reference: `docs/wireframes/` (index.html + README.md, v0.3).
Delivery plan: `docs/roadmap.md`. Decision log: `docs/decisions.md`.

## Core Principles

### I. Spec-First, Milestone-Gated Delivery

- All feature work MUST go through the Spec Kit workflow: specify → clarify → plan → tasks →
  analyze → implement → converge.
- Work MUST be grouped into the milestones of `docs/roadmap.md`. A human reviews only at
  milestone gates.
- Between gates the orchestrator (`/orchestrate`) proceeds autonomously. Clarification
  questions MUST be answered from the wireframes, the roadmap and this constitution, choosing the
  recommended option, and every such decision MUST be logged in `docs/decisions.md`.
- The wireframes are the UX reference. Deviations are allowed and MUST be recorded in
  `docs/decisions.md`.

Rationale: the human's time goes to direction and review at a few deliberate points, not to
answering routine questions mid-flight.

### II. Test-Driven, Targeted, Fast (NON-NEGOTIABLE)

- Red → Green → Refactor: a failing test MUST exist before the implementation code it covers.
- TDD does not mean running the whole suite on every change. While developing, run only the
  tests affected by the change (`vitest related <files>`, `vitest --changed`, or the single
  Playwright spec for the screen touched).
- The full suite (unit, integration and end-to-end) MUST run before a feature is marked done
  and at every milestone gate. It MUST complete in under 5 minutes wall-clock on the developer
  machine. The runner reports its duration, and exceeding the budget is a defect, fixed before
  any further feature work.
- Efficiency rules (MUST):
  - No real network, LLM or CLI calls in tests; use a fake provider and recorded fixtures.
  - No sleeps or fixed waits.
  - Tests run in parallel by default, and expensive setup runs once.
  - Each test covers one behavior, uses Arrange / Act / Assert, and has a behavior-describing
    name.
- Coverage SHOULD reach 85% of lines on new code. It MUST NOT be padded with low-value tests.
- Zero skipped tests are allowed at a gate.

Rationale: tests drive the design and catch regressions only if they are cheap enough to run
constantly. A slow suite stops being run.

### III. End-to-End Tests Run in the Background

- Every user-facing screen MUST have Playwright E2E coverage.
- E2E MUST always run headless. It never opens visible windows or takes focus from the
  developer's desktop: `headless: true` in config, no headed/UI/debug modes in any script the
  orchestrator runs, no `bringToFront`.
- E2E tests run the real frontend and backend against the fake AI provider and a temporary
  library folder.
- E2E tests SHOULD stay few and journey-focused. Detailed cases belong in unit and integration
  tests.

Rationale: E2E proves the screens work end to end, and it must not interrupt the person using the
machine.

### IV. Files Are the Source of Truth

- Content and user data MUST be stored as Markdown (MDX only where components are needed) with
  YAML front matter, or as YAML for pure configuration, in plain folders. This covers questions,
  taxonomy, level scale, rubrics, personas, prompts, stories, roles, research briefs, plans and
  sessions.
- No proprietary or binary database may be the source of truth. Any index or cache MUST be
  rebuildable from the files.
- Every file type MUST have a schema validated at load time, with errors that name the file and
  the field.
- Built-in seed content lives in the repo under `content/`. The user's library lives in a
  configurable folder (default `~/InterviewPrep`).
- Prompts are files too, never string literals buried in code.

Rationale: people, git and other agents can read, diff and edit plain files. Nothing is locked in
a proprietary format.

### V. AI Behind Provider Interfaces, Configured per Job

- Every AI capability MUST sit behind an interface: interviewer, coach and plan, grader,
  extraction, company research, and later speech-to-text and text-to-speech. Feature code never
  calls a concrete provider.
- v1 has two LLM providers, both driven through the user's own signed-in CLI:
  - Claude through the Claude Code CLI (`claude -p`). This is the default.
  - Gemini through the Antigravity CLI (`agy -p`).
- Both providers are called with `--model`, `--effort`, `--json-schema` and stream-json, with
  tools and permissions shut off except where a job needs them, such as web access for research.
- The provider, model and effort for each job MUST be set in one config file
  (`config/ai.yaml`) with documented defaults.
- Structured outputs MUST be validated against schemas.
- The app MUST NOT store credentials and MUST NOT silently fall back to another provider or
  model.
- The app MUST state what leaves the machine: transcripts and role data go to Claude. Audio and
  personal documents are never sent to research agents.

Rationale: model choice and reasoning depth matter for technical grading, so they are explicit and
tunable. The interface lets providers be compared and swapped per job.

### VI. Suggestions, Not Silent Changes

- Anything the AI infers MUST be shown with its source: extracted inbox items, level mappings,
  plan changes, research findings.
- Each inference is either confirmed by the user or applied with an entry in a change log that
  can be undone.

Rationale: the coach is only trustworthy if the user can see why something changed and reverse
it.

### VII. Simple, Accessible UI

- Each screen MUST have one primary action and give immediate feedback.
- The UI MUST be keyboard and screen-reader accessible (labels, visible focus, contrast) and MUST
  work at 360 px width.
- The wireframes define structure. Visual design follows a small token-based design system,
  defined in the first UI feature.

Rationale: a practice tool is used under pressure, and clarity beats density.

### VIII. Small, Modular, Typed Code

- TypeScript strict across frontend and backend.
- Feature modules expose a public interface and MUST NOT import each other's internals.
- Functions SHOULD stay at 30 lines or fewer. A longer one needs a reason in the plan's Complexity
  Tracking.
- No speculative abstractions (YAGNI).
- Lint and typecheck MUST pass before any commit.

Rationale: small typed modules let agents and people change one area safely.

### IX. Lightweight Automated Review

- Each feature gets exactly three automated checks:
  1. `/speckit-analyze` before implementation (artifact consistency).
  2. `/code-review` after implementation (correctness, applied with `--fix`).
  3. `/speckit-converge` (spec coverage).
- Findings MUST be fixed or explicitly waived in `docs/decisions.md`.
- No review step may wait on a human between gates.

Rationale: automatic review catches most defects cheaply, and keeping it to three checks keeps the
process light.

## Technology Constraints

- Node.js ≥ 22 (developer machine runs 25) and TypeScript, in npm workspaces.
- Frontend: Vite + React. Backend: Hono on `@hono/node-server`, bound to `127.0.0.1` only.
- Testing: Vitest for unit and integration, with backend routes tested in-process via
  `app.request` and no open ports. Playwright for E2E.
- zod schemas validate files and AI outputs. gray-matter and MDX tooling handle content.
- Runs locally only: no accounts, no telemetry, no hosted backend.

## Development Workflow & Quality Gates

- Each milestone has a branch `mN-<name>`. Feature branches are created from it and merged back
  once the feature's checks pass. The human reviews the milestone branch at its gate, and it is
  merged to `main` on approval.
- Commit messages describe behavior. Lint and typecheck are clean before every commit.
- Gate checklist (all MUST):
  - The full suite is green in under 5 minutes, and its duration is recorded.
  - Lint and typecheck are clean, with zero skipped tests.
  - Decisions and waivers are logged in `docs/decisions.md`.
  - A milestone review note is written at `docs/milestones/MN-review.md`, with headless
    screenshots of new screens.

## Governance

- This constitution supersedes other practice documents. `CLAUDE.md` gives runtime guidance and
  MUST NOT contradict it.
- Amendments are made through `/speckit-constitution`, with a semantic version bump (MAJOR for
  removed or redefined principles, MINOR for new or expanded ones, PATCH for wording) and a Sync
  Impact Report.
- Every plan's Constitution Check gates on these principles, and the orchestrator checks
  compliance at each milestone gate. Violations need a recorded justification or a fix.

**Version**: 1.1.0 | **Ratified**: 2026-12-19 | **Last Amended**: 2026-12-19
