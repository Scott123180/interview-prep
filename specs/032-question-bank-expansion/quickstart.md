# Quickstart: Question bank expansion

1. `npx vitest run apps/server/src/content/seed.test.ts apps/server/src/content/seedQuality.test.ts` — counts, required fields, references, no duplicates, zero load issues.
2. `npx vitest run apps/server/src/questionBank/questionFile.test.ts` — every built-in question round-trips through the writer with its new keys.
3. `npx playwright test e2e/question-bank.spec.ts` — the detail page shows Why, Pitfalls and References.
4. `npm run dev`, open Question bank: four non-coding categories with ≥ 50 questions; open any new question.
5. `npm run test:all` — green, < 300 s, zero skipped.
