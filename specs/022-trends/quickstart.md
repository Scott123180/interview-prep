# Quickstart: Trends

## Automated

```bash
npm run test:changed            # while working
npx playwright test e2e/trends.spec.ts
npm run test:all                # before done (< 300 s)
```

## By hand

1. `npm run dev` with a library holding a few graded sessions from the last 30 days (some with voice
   answers).
2. Open History, press Trends: type averages, weakest rubric items with changes, delivery tiles.
3. With a plan holding a foundation target for a type, its row shows the readiness label; hover it
   to read the number with its trend.
4. Open Plan or Today and hover a readiness label: the text ends with the trend when the target has
   more than three graded sessions.
5. Point the library at an empty folder: the tab shows the empty states.
