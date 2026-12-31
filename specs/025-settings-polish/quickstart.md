# Quickstart: Settings polish (025)

1. `npm run dev`, open Settings at 1280 px: the AI table shows all six columns, no scroll bar.
   Narrow the window below about 1000 px: each job becomes a stacked block.
2. Press "Test model" on Grader: "Passed: Claude · Opus 5.5 answered in N.N s".
3. Change the Grader model, then "Restore defaults" → confirm: Grader returns to Opus 5.5 · high.
4. Speech to text: with the setup done and the model not downloaded, press Download model and watch
   the progress bar. No Restart button unless it failed.
5. Voices: open Interviewer voice, pick "Ryan (US English, medium) · download, about 63 MB": the
   progress bar fills, then Ryan is selected.

Tests: `npm run test:changed`, `npx playwright test e2e/ai-settings.spec.ts e2e/settings.spec.ts`.
