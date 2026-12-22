# Quickstart: Practice for a role

1. `npm run dev`, open a role with a job description (Roles → a card) → Prep tab.
2. "Extract themes" (real CLI) or, with `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml`,
   the scripted answer; check `roles/<slug>/themes.yaml` holds `status: suggested`,
   `extracted_with` and quotes. Confirm.
3. "Practice this round" on an upcoming round → Practice shows the role, round, level and type
   preselected → Start → answer once → End.
4. Check `sessions/<id>/session.md` has `role:` and `round:`, the role's Timeline shows
   "Practiced …", the Prep tab lists the session, and History with Role = the company shows it.
5. Tests: `npm run test:changed`; journey: `npx playwright test e2e/practice-for-role.spec.ts`.
