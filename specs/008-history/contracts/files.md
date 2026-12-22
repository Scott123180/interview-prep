# Files: History (008)

No new file formats. The record reads 006's `sessions/<id>/session.md` and `scratchpad.md` and
007's `sessions/<id>/feedback.md` exactly as specified in their contracts. Deleting a session
removes `sessions/<id>/` with everything in it.

## Fixture library: `e2e/fixtures/library/sessions/`

Copied into the E2E and screenshot temp libraries when the run starts (never into a real library).

| Folder | Type / persona / level | Questions | Report |
|--------|------------------------|-----------|--------|
| `2026-11-12-open-ended-friendly-recruiter` | open-ended / friendly-recruiter / senior_em | open-tell-me-about-yourself | none (ended early) — deleted by the E2E journey |
| `2026-11-30-behavioral-bar-raiser` | behavioral / bar-raiser / senior_em | behavioral-led-incident, behavioral-outside-your-area | lean-no (Q1 2/5) |
| `2026-12-09-behavioral-hiring-manager` | behavioral / hiring-manager / senior_em | behavioral-led-incident, behavioral-unclear-requirements | lean-hire (Q1 4/5), transcript mentions "canary rollout" |
| `2026-12-15-people-management-staff-engineer` | people-management / staff-engineer / senior_em | people-design-hiring-loop | none |

Each `feedback.md` validates with `FeedbackFrontMatterSchema` against the `behavioral-em` rubric.
