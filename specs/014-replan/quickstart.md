# Quickstart: Re-plan when behind schedule

1. Seed a library from `e2e/fixtures/library` and `e2e/fixtures/plan-library`, then set
   `plans/main/plan.yaml`'s `start` to the Monday one week before this week's Monday.
2. `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev`.
3. Open `/today`: the banner names what is behind and links to Re-plan.
4. Open `/plan`: the Schedule card shows the state and reasons; an over-capacity week offers
   "Fit to 5 h".
5. Open `/plan/catch-up`: Trim to essentials is selected with its preview; switch options and the
   preview follows; `plan.yaml` is unchanged.
6. Apply: `/plan` shows the trimmed plan and a "Re-plan" entry; Undo restores the plan.
7. Tests: `npm run test:changed`; `npx playwright test e2e/plan.spec.ts`; `npm run test:all`.
