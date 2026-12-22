# Quickstart: History (008)

## Automated

```bash
npm run test:changed                    # while working
npx playwright test e2e/history.spec.ts # the two journeys
npm run test:all                        # before done (< 300 s)
npm run screenshots -- M2               # gate captures, seeded library, no AI call
```

## By hand

1. Copy `e2e/fixtures/library/sessions/*` into a scratch library and point Settings at it (or run
   `npm run dev` with your own library after a few mocks).
2. History lists the sessions by week, newest first; each row shows date, type, level, persona,
   question count, signal or "Not graded", and duration.
3. Pick Type = Behavioral and Grading = Lean hire; search "canary". The URL holds the filters;
   reload keeps them. The row shows a snippet with "canary" marked.
4. Open the row: transcript with "4/5" on Q1, the scratchpad, "See feedback report" → the report.
5. Open "All attempts" on Q1: two attempts; check both → side by side with scores, strengths, gaps.
6. Edit `signal:` in a fixture `feedback.md` by hand; reload History: the row changes.
7. Open the open-ended session, Delete session → confirm: back on History with "Deleted the
   session from Nov 12."; the folder is gone.
