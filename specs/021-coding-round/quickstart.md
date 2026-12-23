# Quickstart: Coding round (021)

## Automated

```bash
npm run test:related -- apps/server/src/coding/runner.ts      # real tiny Python/Node runs
npm run test:related -- apps/server/src/practice/codingRound.ts apps/server/src/routes/practice.ts
node_modules/.bin/playwright test e2e/coding.spec.ts
npm run test:all
```

Expected: runner tests cover pass/fail, timeout kill, output cap, blocked network (Node fetch,
Python socket), blocked write outside the temp dir (Node) in a few seconds; the E2E journey opens a
coding problem, types a solution, runs the examples, reveals hint 1, submits, ends, sees the tests
and hints in the report and the code in History.

## By hand

1. `npm run dev`, Practice → Coding → Start interview.
2. Type a solution; Run tests; Submit; reveal a hint.
3. Stay idle 60 s: the interviewer asks what you are thinking.
4. End; the report shows tests, code comments, complexity, hints; History shows the code.
5. `ls ~/InterviewPrep/sessions/<id>/`: `session.md`, `solution.py`, `feedback.md`.
6. Rename python3 out of PATH (or `INTERVIEW_PREP_PYTHON=/nope npm run dev`): Python shows
   "Python not found"; TypeScript still runs.
