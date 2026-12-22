# M4 review: coach and the layered plan

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173. Today now leads.

1. **Prep plan → Getting started** (`/plan/start`): four steps covering your direction, hours and
   days, a self-check, and the roles to include. The planner AI drafts the plan, then code holds it
   to your practice days, the mock limit, at least 25% on the foundation, and your weekly hours.
2. **Plan** (`/plan`):
   - Layers (foundation plus one per role) with their share of time.
   - Weeks with planned against available time, and a layer filter.
   - Items that tick off when a matching session finishes, with Practice links filled in.
   - Readiness labels (the number shows on hover), and rules you can edit.
   - **What changed**: every change, including inbox ones, with Undo.
3. **Today:**
   - The coach's pick with its reasons, plus Start or Not today.
   - This week's progress, rounds in the next 14 days with readiness, your last signal, new
     inbox items, and nudges.
4. **Falling behind:** Today shows a banner and the plan shows the state. Small slips roll forward
   once on their own, with Undo. **Catch-up** offers Trim to essentials, Add time, Narrow focus,
   Pause for a week or Rebuild. Each shows a preview first, and one Undo reverts the whole re-plan.
5. **Coach** (`/coach`):
   - Four modes: Ask anything, Weekly check-in, Debrief a session, Prep a question.
   - You choose what the coach can see and get the exact text that's sent.
   - It can propose a plan change, shown as a preview with Apply, Dismiss and Undo.
   - Conversations are saved as Markdown and can be resumed.
   - You can reach it from the feedback report, Today, catch-up and question detail.

New files in your library: `plans/main/` (intake, plan, change log, picks) and `coach/`.

## Screenshots

In `docs/milestones/M4/`:

- [Today](M4/25-today-coming-up.png)
- [Today, behind](M4/27-today-behind.png)
- [Getting started](M4/22-plan-intake.png)
- [Plan](M4/03-plan.png)
- [Catch-up](M4/28-plan-catch-up.png)
- [Coach's pick](M4/24-practice-coach-pick.png)
- [Coach conversation](M4/26-coach-conversation.png)
- [Role readiness](M4/23-role-prep-readiness.png)

## Decisions to look at (flagged `review`)

- **D-170:** building a plan saves it right away as an undoable change. There's no separate
  "Accept plan" step.
- **D-171:** Getting started has four steps, with no Baseline step.
- **D-177:** the order the plan's rules are applied in after the AI drafts (days, mock limit,
  foundation floor, capacity).
- **D-193:** Today lists your plan items read-only. You mark them done on the plan screen.
- **D-194:** Start opens Practice filled in, rather than starting the interview straight away.
  There's no "Short on time?".
- **D-195:** the coach's pick scoring formula.
- **D-207, D-209:** catch-up keeps the wireframe's four cards, with Rebuild as a separate panel.
  "Talk it through" now links to the coach.
- **D-216:** catch-up's default amounts, for example Add time is at most 2 h a week for 2 weeks.
- **D-220:** what the coach sees by default in each mode.
- **D-222, D-227:** which plan changes the coach may propose, and how they're checked.
- **D-224:** left off the Coach screen: the Question bank and Résumé toggles, the "This week"
  box, the microphone, and hints during a live session.

## Blocked or deferred

Nothing is blocked. Hints during a live session are deferred (D-224). Story context waits for
M6.

## Numbers

- Features done: 4 of 4.
- Tests: 1,821 Vitest and 32 Playwright, none skipped.
- Full `test:all`: 27.5 s against the 300 s budget, green twice in a row. No real AI calls.

## Next milestone

M5, voice: answer out loud through a local speech-to-text sidecar that reuses your speech-to-text
repo, with spoken interviewer and coach voices and audio replay.
