# Quickstart: Coach chat

## Automated

- `npm run test:changed` while working; `npx vitest run apps/server/src/coach apps/server/src/plan/coach.test.ts apps/web/src/coach`.
- `npx playwright test e2e/coach.spec.ts` (ask journey) and `npx playwright test e2e/plan.spec.ts`
  (ends with the debrief → proposal → Apply → Undo journey).
- `npm run test:all` before done (< 300 s); `npm run screenshots -- M4` adds `coach` with the
  fixture conversation and its pending proposal.

## By hand (fake provider)

1. `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev`, library with the E2E
   fixtures.
2. Open a feedback report → "Debrief with coach": the summary names "This session: transcript and
   report"; send a message; the reply streams; the proposal card shows a preview; Apply; the plan's
   What changed lists "Coach: …"; Undo.
3. Coach → untick every source: "Only your messages are sent."; send; reload; open the
   conversation from the list; send again; delete it.
4. A real provider: set the coach job in Settings; the side panel names it.
