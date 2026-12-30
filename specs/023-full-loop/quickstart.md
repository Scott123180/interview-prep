# Quickstart: Full loop

## Automated

- `npm run test:changed` while working; `npx playwright test e2e/full-loop.spec.ts` for the
  journey; `npm run test:all` before done.

## By hand (fake provider)

1. `AI_PROVIDER=fake npm run dev`, open http://127.0.0.1:5173/practice?tab=all.
2. Choose Full loop with General at Senior EM: the standard EM loop lists four rounds
   (contracts/files.md). Leave out System design and Hiring manager, press Start loop.
3. Round 1 opens with "Loop round 1 of 2". Answer, then End: the panel offers "Start round 2:
   Behavioral". Press it, answer, End: "Loop complete", "See the loop report".
4. On /loops/<id> press Grade the loop: rounds grade in turn, then the debrief appears.
5. History shows both rounds with "Loop round N of 2" links; `loops/<id>.yaml` in the library holds
   both session ids; each `session.md` has `loop:`.
6. With a role that has upcoming rounds, its Prep tab's "Practice the full loop" opens the form on
   Full loop with that role's rounds.
