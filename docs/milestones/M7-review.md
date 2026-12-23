# M7 review: system design and coding rounds

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **System design.** In Practice, pick **System design**, or press "Practice this question" on a
   system design question. Rounds are 45 minutes.
   - **Phase tracker:** seven timeboxed phases, from requirements to wrap-up. It has Next phase,
     and the interviewer suggests "Move on" when it's time. Clicking a phase makes it the current
     one.
   - **Excalidraw whiteboard:** you really draw. It works offline, and nothing leaves your
     machine except text.
   - **What the interviewer sees:** shows your drawing as the text sent to the AI (components,
     connections, notes). It is resent only when the drawing changes.
   - **Notes panel:** for requirements and numbers.
   - **Report:** a system design rubric for EM and IC, a review of each phase, and comments on
     your diagram.
   - **History:** shows the final drawing.
2. **Coding.** In Practice, pick **Coding**.
   - **Layout:** the problem, examples and constraints sit on the left. A CodeMirror editor for
     Python or TypeScript sits on the right, with Reset to starter and autosave.
   - **Tests:** **Run tests** checks the examples. **Submit** adds the hidden tests, which show as
     counts only.
   - **Hints:** hints 1 and 2 come from the problem. Hint 3 and later are tailored to your code.
     Every hint lowers the Independence score.
   - **Silence:** after 60 s without activity, the interviewer asks what you're thinking.
   - **Report:** test results, complexity, and comments on specific code lines.
   - **History:** shows your final code.

Your code runs locally in a throwaway folder, with a 5 s timeout, caps on output and memory, and no
network. This is isolation for your own code on your own machine. It is not a security boundary
against hostile code (D-350).

## Screenshots

In `docs/milestones/M7/`:

- [Live system design](M7/37-live-system-design.png)
- [System design report](M7/38-system-design-report.png)
- [Diagram in History](M7/39-history-diagram.png)
- [Live coding](M7/40-live-coding.png)
- [Coding report](M7/41-coding-report.png)

## Decisions to look at (flagged `review`)

- **D-328:** the drawing is saved in Excalidraw's own JSON file. The constitution prefers
  Markdown/YAML, so this is a recorded exception. The file is validated on save.
- **D-333:** clicking a phase makes it current. Phases before it show as done, and phases you
  skipped show as skipped.
- **D-347:** hints lower the grade. The grader sees them, and the Independence score is capped
  by how many you used.
- **D-350:** the runner's isolation is best-effort, as described above.
- **D-359:** the coding screen follows the wireframe's two columns and adds Submit, Reset and the
  phase tracker.

Other things to know:

- Excalidraw expects React 18, so React 19 is pinned and npm prints a warning (D-335).
- Excalidraw's fonts add 13 MB to the built app.
- One seed coding question has no tests, so coding rounds skip it (D-357).

## Numbers

- Features done: 2 of 2.
- Tests: 2,548 Vitest, 42 Playwright and the sidecar pytest suites, none skipped.
- Full `test:all`: 35.5 s against the 300 s budget, green twice in a row.
- All 44 screenshot captures were green twice in a row.

## Next milestone

M8, the last one: Trends in History, full multi-round interview loops for a role, and offers with
a negotiation coach.
