# Quickstart: Content library (002)

## Prerequisites

`npm install` at the repo root. Node 22+.

## Automated checks

- `npm run test:related -- apps/server/src/content` — the content module tests.
- `npx playwright test e2e/content-api.spec.ts` — headless API smoke through the real servers.
- `npm run test:all` — full suite.

## Manual check

1. `npm run dev`, then `curl -s localhost:4317/api/taxonomy | head` — five categories with
   counts; `curl -s 'localhost:4317/api/questions?category=coding' | head`.
2. In the library folder (Settings), create
   `questions/behavioral/conflict/my-question.md` with front matter
   `category: behavioral` / `subcategory: conflict` and a line of text. Within a second
   `curl -s 'localhost:4317/api/questions?source=mine'` lists it.
3. Change `category` to `behavioural` and save. `curl -s localhost:4317/api/content/issues`
   names the file and the field `category`; the question is gone from the list.
4. Performance (SC-003): copy one question into 1,000 files in a scratch library and time
   `GET /api/content/issues` after a reload; the reload finishes in under 2 s.
   Measured 2026-12-21: 1,041 questions (1,000 library + 41 built-in) build in 240–350 ms.
