# Quickstart: System design round in one window

1. `npm run dev` (fake provider: `AI_PROVIDER=fake`), open a system design question, Practice this
   question, Start interview.
2. At 1280 × 800: no page scroll; header with seven phase pills; problem and interviewer on the
   left; canvas and notes on the right; the answer box fully in view.
3. Draw, type notes, watch the notes head go Saving… → Saved; open "What the interviewer sees".
4. Narrow the window under 1024 px: tab bar Problem / Diagram / Notes / Interviewer; the answer
   input stays at the bottom.
5. Tests: `npx vitest run apps/web/src/practice/DesignLayout.test.tsx`,
   `npx playwright test e2e/system-design.spec.ts`.
