# Research: System design round in one window

## R1 Generalize the workspace, do not copy it

Decision: the right side of `Workspace` takes two named areas (`main`, `lower`) instead of fixed
code and test results. Rationale: the header fit, splitters, narrow tab bar, F6 and the shortcuts
dialog are the parts the M11 gate tuned (D-575); a copy would drift. Alternative: a second
`DesignWorkspace` component, rejected as duplication.

## R2 Notes pane on the workspace's `Console`

Decision: Notes and "What the interviewer sees" are `Console` tabs, the board's save state is the
summary line, Hide folds it. Rationale: the console already has tabs, an always-shown summary and
fold; the notes text is held by the layout, because `Console` mounts only the current tab.

## R3 Canvas size changes

Excalidraw observes its container's size (ResizeObserver) and re-measures, so dragging the notes
splitter or switching narrow tabs needs no extra code. The E2E checks the canvas is drawn after a
narrow tab switch (SC-003, US4).

## R4 Space on the canvas

Excalidraw pans while Space is held on the canvas. Push to talk ignored only text fields and
controls, so both fired. `.excalidraw` joins the ignored targets; Ctrl+Shift+M still toggles
(D-582).
