# Quickstart: Typed mock interview (006)

## Automated

- `npm run test:changed` while working; `npx playwright test e2e/practice.spec.ts` for the
  journeys (headless, fake provider scripted by `e2e/fixtures/ai-script.yaml`).
- `npm run test:all` before done (green, no skips, under 300 s).

## By hand with the fake provider

1. `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev`.
2. Open http://localhost:5173/practice. All options is selected; press "Start interview".
3. The live screen (no navigation) streams the scripted question. Type an answer with "the
   situation was … my goal was … I decided … as a result …": S, T, A and R are marked.
4. Send: the scripted follow-up appears ("Question 1 of 4" stays). Answer again: the next turn
   arrives. Type notes in the Scratchpad.
5. "End interview" → confirm → "Session saved" page with the file path.
6. Open that folder: `session.md` front matter lists the questions asked; the body is the
   transcript; `scratchpad.md` holds the notes. The questions are gone from "Never practiced".

## By hand with Claude

Run `npm run dev` with the Claude Code CLI signed in, choose Behavioral, 1 question, and check a
real interviewer greets you, asks one question, follows up at most twice and closes.
