# Quickstart: validate 036

Prerequisites: `npm install`; containers set up (`npm run coding:images`, M10).

1. `npm run test:changed` while working; `npx playwright test e2e/solo-coding.spec.ts` and
   `e2e/coding.spec.ts` for the screens.
2. `npm run dev`, open http://127.0.0.1:5173/practice?tab=solve:
   - the list shows 145 problems with patterns, Start next problem opens the weakest pattern's
     easiest unsolved problem;
   - write a solution, Run tests, Submit → Result says Solved; Review my solution (Claude, says
     what it sends); Show reference solution (Python);
   - History lists "Solo coding" and opens it read-only; Trends shows the solo card.
3. Start a coding mock from the question page: at 1280 × 800 nothing scrolls, the interviewer and
   answer input are under the problem, the editor fills the right; narrow the window below
   1280, 1080 and 1024 px: times drop, the stepper becomes a menu, then the tab bar.
4. `npm run test:all` green under 300 s with zero skips.
