# Quickstart: Prep plan

1. `npm run dev` (or `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev`).
2. Open `/plan` → "Get started" → fill the four steps → "Build my plan" → "Open my plan".
3. Check `~/InterviewPrep/plans/main/{intake.yaml,plan.yaml,changes.jsonl}` are readable.
4. Choose a role in Show; follow an item's Practice link and finish a one-question session; the
   item shows done with a session link.
5. Edit rules (remove a day) → items move, What changed lists it → Undo.
6. Move a role round date by a week on the role page → open the plan: an Auto-adjust entry.
7. Tests: `npx vitest run apps/server/src/plan`, `npx playwright test e2e/plan.spec.ts`,
   `npm run test:all`.
