# UI: Re-plan (014)

## Today (`/today`)

- Banner (in 013's slot) when `plan.schedule.state` is `behind` or `at-risk`: `aside` labelled
  "Behind schedule", dashed card: `<b>` headline ("3 items behind (2.5 h)." or "Kestrel Health's
  Recruiter screen is tomorrow with 1 item open (30 min)."), text "No problem — the coach has a
  lighter version ready.", link "Re-plan" (`/plan/catch-up`).

## Prep plan (`/plan`)

- Schedule card (`region` "Schedule", above the layers): state label ("On track", "Slightly
  behind", "Behind", "At risk"), reasons list, link "Re-plan" when behind or at risk, else link
  "Re-plan options" (both `/plan/catch-up`). Hidden when the plan has no current week.
- Week flags: an over-capacity flag of this week or later gets a link "Fit to 5 h"
  (`/plan/catch-up?week=<n>`, accessible name "Fit week <n> to 5 h"); 012's placeholder note is
  removed. Past weeks keep the flag text only.
- What changed: source tag "Re-plan" for re-plan entries; their details listed (012's details).

## Re-plan (`/plan/catch-up`, wireframe `catch-up`)

- Back link "← Prep plan". `h1` "You're a bit behind. Let's re-plan." (slightly behind, behind,
  at risk) or "You're on track." (on track); week scope: "Fit week 3 to 5 h".
- Facts: the schedule reasons as a paragraph (`.sub`).
- No library / no plan / ended: the message and a link ("Get started", "Revise plan").
- Options: `radiogroup` labelled "Ways forward"; each option a radio card with label, tag "coach
  recommends" on Trim, summary; unavailable options are disabled with their note.
- Option inputs below the cards (only for the selected option): Add time → number inputs "At
  most extra hours a week" (step 0.5) and "For how many weeks" + button "Update preview"; Narrow
  focus → select "Role to set aside" (preview updates on change).
- Rebuild (secondary, not a card): `region` "Rebuild the remaining weeks": text "The planner
  (<Provider> · <model> · <effort>) rebuilds weeks <n>–<m> from your progress. Sent: the plan's
  remaining weeks, what you have done and missed, your scores and the included roles' details."
  + button "Ask the planner" (busy: "The planner is rebuilding your weeks… this can take a few
  minutes."; `aria-busy`). Its preview replaces the option preview when present and selected.
- Preview (`PlanDiff`, `region` "What <label> changes"): list rows "− <title>" (dropped), "=
  <titles> · must-do", "→ <title> moves from week 2 to week 3", "+ <title> (week 2)", each with
  its layer tag and reason; table "Hours per week" (week, before, after: "4.5 h of 5 h → 5 h of
  7 h"); list "Readiness targets" ("Northwind · Onsite · System design: 2 h → 1 h of practice";
  "No practice left" flagged); warnings `notice-warning`; empty: "Nothing changes with this
  option."
- Actions: primary button "Apply" (disabled without a preview or while busy), hint "Undo any time
  from What changed." Apply → navigates to `/plan` (status "Applied: <summary>"). Errors
  `role="alert"`; stale: the message plus the new preview loaded.
