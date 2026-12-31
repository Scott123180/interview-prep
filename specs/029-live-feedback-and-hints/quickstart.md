# Quickstart: Live feedback and coach hints

1. `npm run test:changed` while working; the journey: `npx playwright test e2e/practice.spec.ts -g "coach"`.
2. Manual (fake AI): `npm run dev` with the fake provider, start a behavioral mock with Feedback "After each answer", answer question 1, see the note in Answer notes; press "Ask the coach for a hint", see it in the Coach panel; end and see both in the report's Q1 review. Contracts: [api.md](contracts/api.md), [ui.md](contracts/ui.md); data: [data-model.md](data-model.md).
3. Full check: `npm run test:all` (< 300 s, zero skips).
