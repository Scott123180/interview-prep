# Quickstart: Feedback report (007)

## Automated

```bash
npm run test:changed            # while working
npx playwright test e2e/feedback.spec.ts
npm run test:all                # before done (< 300 s)
```

## By hand with the fake provider

1. `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev`.
2. Practice → 1 question → Conflict → Start; answer with the two answers in `e2e/feedback.spec.ts`.
3. "See your feedback": grading runs, then the report shows Lean hire, scores, a green highlight,
   the stronger outline and next steps. `sessions/<id>/feedback.md` exists.
4. "Retry this question": Practice opens with "One question" and the question selected.
5. Reload `/feedback/<id>`: the report reads from the file, no AI call.

## By hand with the real grader (optional, spends usage)

1. `npm run dev`, run a short behavioral mock, end it; the report grades with `config/ai.yaml`'s
   grader (Opus 5.5, high effort). Expect 30 s to a few minutes.
2. Check every highlighted passage appears in your answers (SC-002).
