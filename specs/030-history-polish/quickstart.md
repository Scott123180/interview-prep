# Quickstart: History polish

1. `npm run test:changed` while working; `npx playwright test e2e/history.spec.ts` for the journey.
2. Manual check with the screenshot library: `npm run screenshots -- M9`, then open `history-plan-weeks` and `history-coach-chats`:
   - "Last week · plan week 1" holds the Dec 22 check-in conversation (Coach · Weekly check-in · … · N messages) and the Dec 24 session with "Plan ✓".
   - Weeks before Dec 21 keep "Week of …" headings.
   - `/history?type=coach-chats` lists only coach conversations; selecting one opens `/coach/<id>`.
3. Search a word from a coach message: the conversation is listed with the word marked.
4. Full check: `npm run test:all` (green, no skips, under 300 s).
