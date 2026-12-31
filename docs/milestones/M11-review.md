# M11 review: coding practice mode

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **The coding round fits in one window (036).** Question bank › a coding problem › **Practice in
   a mock interview**, then Start.
   - **Layout:** the interviewer sits under the problem and the editor fills its pane. You can
     drag both splitters or move them with the arrow keys, and the console folds away. Nothing
     scrolls the page.
   - **Header:** it measures itself. It shows every phase pill when there's room; otherwise
     upcoming phases drop their times, and then a phase menu takes over. Nothing is cut off.
   - **Shortcuts:** Ctrl+Enter runs, Ctrl+Shift+Enter submits, Ctrl+Shift+M talks (also from
     the editor), and **?** lists them all.
   - **Narrow windows:** a tab bar, with the answer box pinned at the bottom.
2. **Solo practice (036).** Practice › **Solve problems**: filter by pattern, difficulty, status
   and level, see progress by pattern, and use **Start next problem**, which starts from your
   weakest pattern.
   - **Solving screen:** Run and Submit in the containers, a hint ladder, **Show approach**, and a
     timer (off by default; your time is always recorded).
   - **After the first Submit:** the Python reference and **Review my solution** (AI).
   - **Records:** attempts go to History (**Solo coding**) and Trends. They count toward plan
     items that ask for coding problems, not toward readiness.
   - **Other ways in:** **Solve on your own** on coding question pages, and on the coach's
     picks.

## Screenshots

In `docs/milestones/M11/`: [44 live coding](M11/44-live-coding.png),
[60 narrow](M11/60-live-coding-narrow.png), [61 Solve problems](M11/61-solve-problems.png),
[62 solving](M11/62-solo-solving.png), [63 result and review](M11/63-solo-result.png),
[64 in History](M11/64-history-solo.png), plus all the other screens.

## Decisions to look at

- **D-560:** a solo attempt is a `sessions/<id>/session.md` with `type: solo-coding` and a `solo:`
  block. The interview-only fields became optional.
- **D-564:** split sizes and the "Solve in" and "Timer" defaults are kept in the browser, not in
  the library.
- **D-567:** asking for a hint or Show approach also saves the attempt, so the help is recorded.
- **Waivers D-570, D-571:** plan drills match coding problems by category, because plan items
  have no subcategory. Some planned test files were folded into route tests.
- **Gate fix D-575:** the first screenshots showed the bug you reported (D-557) in the real app.
  - At 1280 px the header cut off its phase pills, because the real AI line is much longer than
    the wireframe's. The solo header cut off Next problem.
  - The dock pushed the answer box below the window.
  - Fixed: the header now measures itself instead of using fixed widths, and the dock is more
    compact. The e2e checks now fail on any cut-off header item and need the whole answer box
    in view.

## Blocked or deferred

- Nothing blocked.
- **System design** gets the one-window layout later, as you answered (not in M11; no roadmap row
  yet).
- **Flaky screenshot:** the screenshot `live-answer-note` failed once in 6 runs (the answer box
  kept detaching). It has passed every run since.
- **Still open from M10:** the Go import name clash, untested SELinux mounts, and import keywords.

## Numbers

- **Features done:** 1 of 1 (036).
- **Tests:** 3,666 Vitest and 86 Playwright, plus the sidecar pytest suites, none skipped.
- **Full `test:all`:** 65–66 s against the 300 s budget, green 3 times after the gate fixes.
- **Screenshots:** all 66 captures green in each of the last 6 runs.

## Next milestone

None on the roadmap. M11 is the last planned milestone. The system design one-window layout is a
candidate for the next one.
