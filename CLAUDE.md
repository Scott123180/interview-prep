# CLAUDE.md

Interview Prep is a local-first, coach-led interview practice app for engineering managers and
individual contributors. It is built with spec-driven development (Spec Kit 1.5.1).

## Where things are

- `.specify/memory/constitution.md` holds the binding rules. Read it before changing anything.
- `docs/wireframes/index.html` is the UX reference. Each `<section id>` is a screen, and the
  `NOTES` object in the script holds that screen's numbered requirements.
  `docs/wireframes/README.md` explains them.
- `docs/architecture.md` covers the stack, AI provider, models per job, storage and test commands.
- `docs/roadmap.md` lists the milestones and features with their status. The orchestrator owns
  it.
- `docs/decisions.md` logs every autonomous decision and waiver.
- `specs/NNN-<slug>/` holds the speckit artifacts per feature.

## How work happens

- `/orchestrate` builds the current milestone feature by feature, using the `feature-builder`
  subagent and the speckit skills, and stops at the milestone gate.
- `/orchestrate approve` accepts a milestone under review. `/orchestrate <feedback>` sends it
  back with changes. `/orchestrate status` reports progress.
- Outside the orchestrator, follow the same chain by hand: `/speckit-specify` → `/speckit-clarify`
  → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement` →
  `/speckit-converge` → `/code-review`.

## Non-negotiables (summary; the constitution is authoritative)

- TDD with targeted runs: `npm run test:changed` while working. Before done, `npm run test:all`
  must be green in under 5 minutes.
- Playwright always runs headless and never opens windows or takes focus.
- Content and data live in Markdown/MDX or YAML files, never a proprietary database. Prompts are
  files in `prompts/`.
- All AI goes through the provider interface. v1 providers are the `claude` CLI (the default) and
  the `agy` CLI (Gemini), with provider, model and effort per job in `config/ai.yaml`. Tests use
  the fake provider and never spawn either CLI.
