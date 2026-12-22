# Quickstart: Company research (018)

## Automated

- Targeted while working: `npm run test:changed`, or `npx vitest related --run <files>`.
- Journey: `npx playwright test e2e/research.spec.ts` (headless, fake AI).
- Full: `npm run test:all` (green, no skips, under 300 s).
- Screenshot: `npm run screenshots -- M6` includes `role-research` (fixture brief).

## By hand (fake AI)

1. `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev` with a library that
   has a role.
2. Open the role › Research → "Research this company" → the brief shows five sections, citations
   open new tabs, "1 finding without a source was left out" style line (see the fixture), and the
   file `roles/<slug>/research/<today>-brief.md` exists; the timeline says "Researched the company".
3. "Add to grading" → `role.yaml` has `values:`. Start Practice for the role (behavioral), answer,
   get the report → "Graded with <Company>'s values: …" and a Company values dimension.
4. "Add persona" → `personas/<slug>-<name>.md`; Practice for the role lists it "(from research)";
   General practice does not.
5. "Review questions" → Import review with one duplicate unchecked → Import → collection
   "Reported: <Company>"; the question bank shows "Unverified" on each.
6. Overview shows the level and process hints with Dismiss.

## Live (opt-in, spends one research call)

`npm run smoke:research -- "Northwind Robotics" "Senior Engineering Manager"` — runs the real
research job (Claude CLI with WebSearch and WebFetch only), prints the sections, the number of
sources, dropped findings and the duration. Never part of `test:all`.
