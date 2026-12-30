# UI: coding round (021)

## /practice (006 setup, changed)

Coding is enabled; choosing it sets Length to 45 min when a question count was chosen. Question
detail: Practice this question links for coding questions with a `coding:` block; others say
"This problem has no tests yet."

## /live/:id for a coding session (wireframe `live-coding`) — focus mode

- `h1` "Coding · <Persona>"; tag "Phase: <name>".
- Left column:
  - **Problem** (`region` "Problem"): title, difficulty tag, statement, "Examples" list (input →
    expected), "Constraints" list, signature in the chosen language.
  - **Hints** (`region` "Hints"): revealed hints in order ("Hint 1 · nudge"), button "Reveal hint N
    of M" (busy "Asking the coach…"), "All hints shown." when done, hint "Hints are noted in the
    feedback report."
  - **Phases** (020 tracker).
- Right column:
  - **Code** (`region` "Code"): select "Language" (Python, TypeScript), buttons Reset, Run tests,
    Submit; the editor (`textbox` "Code editor"); hint "Press Esc then Tab to leave the editor.";
    save status. When Python is chosen and missing: `role="alert"` "Python not found…" and Run
    and Submit disabled.
  - **Tests** (`region` "Tests"): `role="status"` summary ("Not run yet", "Running…", "2 of 3
    examples passed", "Stopped after 5 s: …", "Hidden tests: 4 of 5 passed"); a list item per test
    "Example 1 · passed · 0.1 ms" with input, expected, actual, output and error; "Output" block
    for top-level output.
- Interviewer pane as 020, plus tag "Silent m:ss" after 10 s of silence.
- Answer area 006/016; sending waits for the code save.

## /feedback/:id (007, changed)

Cards "Tests" (summary and visible results), "Code comments" (`region`: numbered code lines with
comments under their line; unknown lines listed after), "Complexity" (comment and reference),
"Hints used" (list with times; "No hints used."), and 020's "Phase review".

## /history/:id (008, changed)

For coding sessions: card "Final code" (`region`) with the read-only editor (`textbox` "Final code
(read-only)") or "No code was saved.", and card "Test results" with the final (or last) run.
