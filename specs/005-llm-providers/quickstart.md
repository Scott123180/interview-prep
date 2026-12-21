# Quickstart: AI providers per job

## Automated

- `npm run test:changed` while working; `npx vitest run apps/server/src/ai` for the AI module.
- `npx playwright test e2e/ai-settings.spec.ts` for the Settings journey (headless, fake AI).
- `npm run test:all` before done: no test starts `claude` or `agy` (the adapters run against
  fixtures in `apps/server/src/ai/fixtures/` and fake processes).

## By hand (real CLIs)

1. `npm run dev`, open <http://localhost:5173/settings>.
2. The "AI, per job" box shows the Claude Code CLI and Antigravity CLI lines (version, signed in),
   and six job rows on Claude · Opus 5.5 with efforts low, medium, high, high, low, medium.
3. Change Grader to Sonnet 5.5: "Saved" is announced and `~/.config/interview-prep/ai.yaml` now
   holds `grader: { provider: claude, model: claude-sonnet-5-5, effort: high }`.
4. Switch Interviewer to Gemini (agy): the model list shows the families `agy models` lists and the
   effort list the efforts for that family.
5. Company research: Gemini (agy) is disabled with its reason.
6. Press Test on a row: "Testing…", then "works · N s" (one tiny real call).
7. `npm run smoke:ai` runs the same test for every job from the terminal (spends a few tiny calls;
   not part of `test:all`).
