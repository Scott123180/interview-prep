# Quickstart: Today and the coach's pick

1. `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev` with a library seeded
   from `e2e/fixtures/library` and `e2e/fixtures/plan-library`.
2. Open `/today`: the pick card shows a plan item with coach reasons (after a moment of "writing"),
   This week shows "1 of N done", Coming up lists dated rounds within 14 days with labels.
3. Reload: no new `coach` call (the file `plans/main/picks.yaml` is unchanged).
4. Press "Not today": the first alternate becomes the pick; `not_today` holds the key.
5. Press Start, finish a session: back on Today, the pick is worded again and progress moved.
6. Open `/practice`: Coach's pick is selected; "See all options" shows the form prefilled.
7. Delete `plans/main/plan.yaml`: Today shows "No plan yet" with "Get started"; Practice opens on
   All options.
8. Tests: `npm run test:changed` while working; `npx playwright test e2e/plan.spec.ts`; finally
   `npm run test:all`.
