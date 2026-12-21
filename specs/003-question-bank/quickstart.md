# Quickstart: Question bank (003)

## Prerequisites

`npm install` at the repo root. Node 22+.

## Automated checks

- `npm run test:related -- apps/server/src/questionBank apps/web/src/questionBank` — unit and
  integration tests for the write side and the screens.
- `npx playwright test e2e/question-bank.spec.ts e2e/question-edit.spec.ts e2e/collections.spec.ts`
  — the three headless journeys.
- `npm run test:all` — full suite (must stay under 300 s).

## Manual check

1. `npm run dev`, open `http://127.0.0.1:5173/question-bank`. Five category cards; click
   People management › Performance: the breadcrumb and list follow; Clear returns to all.
2. Search "underperforming": matches from any category, breadcrumb `Search: "underperforming"`.
3. Add question → fill title, text, Behavioral › Failure, EM → Save. The detail shows
   `questions/behavioral/failure/<id>.md`; the file is in your library folder (Settings).
4. Open a built-in question → Edit → add a follow-up → Save. `git status` shows no change in
   `content/`; the library has a file with the same id; the detail says "Your copy of a built-in
   question" and offers "Revert to built-in".
5. Collections → create "Northwind loop", select two questions in the list, Add to collection.
   `collections/northwind-loop.yaml` lists both ids. Never practiced shows every question.
