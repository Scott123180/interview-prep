# Quickstart: Context inbox

Prerequisites: `npm install`; a library folder set in Settings.

## Automated

- Targeted while developing: `npm run test:changed`, or `npx vitest run apps/server/src/inbox`.
- The E2E journeys: `npx playwright test e2e/inbox.spec.ts` (headless, fake provider).
- Full check: `npm run test:all` (under 300 s, zero skipped).

## By hand (fake provider)

1. `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev`, open `/inbox`.
2. Paste the email text from `e2e/inbox.spec.ts` (the Larkspur email), press Add: an item shows
   under "Needs your OK"; `inbox/2026-12-21-…md` exists in the library.
3. Press "Extract suggestions": suggestions show with quotes; one is reported left out.
4. Apply "Move to Screening" and "Add contact": the Larkspur role is in Screening, its Timeline
   shows both with "from the inbox"; `inbox/changes.jsonl` has two lines.
5. Undo the stage change: the role is back in Applied; the timeline shows "Undid: …".
6. Save a `.txt` file into `<library>/inbox/`: within 10 s it shows as a "Watch folder" item and
   the original is in `inbox/done/`.
7. Import questions → paste text → "Find questions": the review step lists the questions.

## With the real CLI

Set the extraction job in Settings, paste a real recruiter email, press Extract, and check that
every suggestion's quote is in the email.
