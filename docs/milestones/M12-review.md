# M12 review: system design workspace and loose ends

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **The system design round fits in one window (037).** Question bank › a system design
   question › **Practice this question**, then Start.
   - **Layout:** it uses the coding round's workspace. On the left are the Problem (with the
     interviewer's brief and the suggested time for each phase) and Transcript tabs, with the
     interviewer and the answer box under them. On the right the canvas fills the pane, with a
     resizable Notes / "What the interviewer sees" pane under it.
   - **Header:** it measures itself; all seven phase pills fit at 1280 px.
   - **Narrow windows:** a Problem / Diagram / Notes / Interviewer tab bar, with the answer box
     pinned.
   - **Unchanged:** phases, saving, grading, the report and History work as in 020. The
     wireframe `#live-system-design` was redrawn to match (v0.5).
2. **Known gaps closed (038).**
   - **Go:** a solution may use names the test harness uses, such as `json`, `fmt`, `main`,
     `ListNode` or `TreeNode`. All 145 problems pass in Go.
   - **Import keywords:** short keywords match whole words only, so `exec` no longer matches
     "execution" and `grow` no longer matches "growth".
   - **Flaky screenshot:** the cause was an app bug. Clicking **Typing** while speech to text was
     still being checked was undone when the check finished, and the answer box disappeared.
     That's fixed.

## Screenshots

In `docs/milestones/M12/`: [41 system design](M12/41-live-system-design.png),
[65 narrow](M12/65-live-system-design-narrow.png), [44 coding round](M12/44-live-coding.png),
plus all the other screens.

## Decisions to look at

- **D-577:** I defined M12 myself, since no milestone followed M11.
- **D-578:** the canvas sits above the notes, with a splitter between them.
- **D-580:** 020's **Next phase** button is gone, as in the coding round. Phases change from the
  header or with **Move on**.
- **D-583:** the header has a new step before the phase menu. The persona leaves the visible
  title (it stays in the tooltip) and the pills get tighter. The coding round gets it too.
- **D-584:** in both rounds the answer box is about four lines tall.
- **D-589:** the whole-word rule for short keywords also applies to a taxonomy in your own
  library. It drops a few prefix matches that used to be right, such as `tree` in "treenode"
  (D-592).
- **D-593 (gate fix):** the screenshots drew the sample diagram before its font loaded, which cut
  off the labels. This affected the screenshots only, not the app.

## Blocked or deferred

- Nothing blocked.
- **Go built-ins:** a Go solution that redeclares built-in names (`len`, `append`, `any`) still
  can't compile. No starter does that (D-588).
- **SELinux:** mounts stay untested; this machine has no SELinux.

## Numbers

- **Features done:** 2 of 2 (037, 038).
- **Tests:** 3,683 Vitest and 87 Playwright, plus the sidecar pytest suites, none skipped.
- **Full `test:all`:** 66–67 s against the 300 s budget, green 3 times at the gate.
- **Screenshots:** all 67 captures green in 3 runs, plus 10 cold runs by 038.

## Next milestone

None on the roadmap. Tell me what you'd like next, or keep adding feedback for a polish milestone.
