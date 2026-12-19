# M0 review: groundwork

**What exists:** rules, architecture, roadmap and orchestrator. There is no app code yet.

## What to look at

1. `.specify/memory/constitution.md` (v1.0.0): nine principles. II and III cover your testing
   rules: targeted TDD runs, the full suite in under 5 minutes, and headless E2E that never takes
   focus. IV is the Markdown/MDX files rule.
2. `docs/architecture.md`: the TypeScript stack, Claude through the CLI with a **model and
   effort for each job**, the Excalidraw drawing approach, and the test commands.
3. `docs/roadmap.md`: M1–M8, 24 features, and the screens each one covers.
4. `.claude/skills/orchestrate/SKILL.md` and `.claude/agents/feature-builder.md`: how the work
   runs between gates.
5. `docs/decisions.md`: D-004 (model defaults) and D-005 (diagrams) are flagged for review.

## How to respond

- `/orchestrate approve` commits M0 on `main` and starts M1 (features 001–004).
- `/orchestrate <feedback>` sends M0 back with changes.

## Next milestone

M1: the app launches, and you can browse, search, add, edit and import questions, all stored as
plain files.
