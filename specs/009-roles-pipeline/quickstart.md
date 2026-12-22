# Quickstart: Roles pipeline

1. `npm run dev`, open http://127.0.0.1:5173/roles.
2. Add role: company "Northwind Robotics", title "Senior EM", track EM, their level "M2", paste a
   job description. Save: the role page opens; `~/InterviewPrep/roles/northwind-robotics-senior-em/`
   holds `role.yaml` and `timeline.jsonl` (one `created` line).
3. Back on Roles, change the card's Stage select to Applied: the card moves lanes; the Timeline tab
   shows "Moved from Researching to Applied".
4. Overview → Suggest level (real CLI, or `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml`):
   the suggestion with evidence appears; Confirm. `role.yaml` has `level.status: confirmed`; the card
   shows "M2 → Senior EM ✓".
5. Edit `role.yaml` by hand (e.g. `stage: offer`) and reload Roles: the card moved.
6. Tests: `npm run test:changed`; `npx playwright test e2e/roles.spec.ts`; `npm run test:all`.
7. Screenshots: `npm run screenshots -- M3` captures Roles and the Northwind role page.
