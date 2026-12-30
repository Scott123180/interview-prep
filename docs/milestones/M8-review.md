# M8 review: trends, full loop, offers

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **Trends.** History › **Trends** (replaces the placeholder). It shows:
   - your average score by type over the last 30 days, with the plan's readiness label beside
     each type;
   - your 3 weakest rubric items, with their change against the 30 days before;
   - delivery: fillers per minute, average answer length (target 2–3 min) and speaking pace.

   It is read from your session files, with no AI call. Readiness labels everywhere now show
   their direction when you hover them ("…, up from 2.9").
2. **Full loop.** Practice › All options › **Full loop**, or "Practice the full loop" on a
   role's Prep tab. Pick a role, whose upcoming rounds are listed, or the standard EM or IC loop.
   You can change each round's type and interviewer, or leave a round out.
   - The live screen shows "Loop round N of M", and an ended round offers "Start round N+1".
   - The loop report page grades the rounds one by one and ends with a debrief.
   - Graded rounds count toward readiness.
3. **Offers.** Roles › **Compare offers**.
   - **Comparison:** level, base, bonus, equity, sign-on, an estimated year 1 total, team and
     decide-by, side by side. Offers are entered on a form, or pulled from an offer letter in
     the Inbox (Apply and Undo).
   - **Priorities:** chips, saved as you press them.
   - **Negotiation coach:** next steps in deadline order, each opening the coach in a new
     "Offers and negotiation" mode (draft an email, role-play the recruiter call, team-match
     questions).
   - **Status:** an offer can be marked accepted or declined.
   - **Privacy:** compensation stays in your library and goes only to the coach provider, or to
     extraction when you press Extract.

## Screenshots

In `docs/milestones/M8/`:

- [History Trends](M8/43-history-trends.png)
- [Full loop in Practice](M8/44-practice-full-loop.png)
- [Loop report](M8/45-loop-report.png)
- [Offers](M8/46-offers.png)
- [Offer form](M8/47-offer-form.png)
- [Coach in offers mode](M8/48-coach-offers.png)

## Decisions to look at (flagged `review`)

- **D-366:** "readiness model" adds a trend to the plan's readiness. It is not a new formula.
  Trends shows the readiness label per type, which the wireframe doesn't have.
- **D-376:** during 022, one `test:all` run had a single Vitest failure that wasn't captured. It
  has not come back in 4 runs then, or in 3 at this gate.
- **D-377:** the loop's overall signal is the lower of the two middle round signals. If any round
  is a strong no, it is "Lean no" at best. It is labelled a practice estimate.
- **D-380:** with Full loop chosen, the round list replaces the Interviewer, Pushback and
  Questions-from controls.
- **D-382:** a loop is a chain of ordinary sessions, tied together by a new `loops/<id>.yaml`
  library file.
- **D-387:** an onsite row that names several interviews becomes one loop round each. Parts with
  no type, like "VP chat", are left out until you pick one.
- **D-393:** role-play is a typed coach conversation where the coach plays the recruiter until
  you ask for feedback. There is no separate role-play screen, and it isn't graded.

Other things to know:

- **Year 1 total:** base + bonus + sign-on + RSU grant ÷ vesting years. Options are shown as
  "+ options", not valued (D-395). The RSU figure is the grant's value, so "600,000 RSU" means a
  $600k grant, not 600,000 shares.
- **Offers additions:** Edit links, a decided list and an add-offer picker. The wireframe doesn't
  show them.
- **Fixture dates:** the gate's `today-coming-up` screenshot failed because a fixture date had
  passed. I moved it forward (D-407). The screenshot server uses the real clock, so these dates
  will drift again.
- **Seed questions:** 3 were widened to more levels, so every standard loop can start at every
  level (D-388).

## Blocked or deferred

Nothing blocked.

## Numbers

- **Features done:** 3 of 3 (022 trends, 023 full loop, 024 offers).
- **Tests:** 2,796 Vitest, 46 Playwright and the sidecar pytest suites, none skipped.
- **Full `test:all`:** 40.6 s and 39.8 s against the 300 s budget, green twice in a row after the
  fixture fix.
- **Screenshots:** all 50 captures green twice in a row.

## Next milestone

None. M8 is the last milestone on the roadmap.
