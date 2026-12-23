# Implementation Plan: Coding round

**Branch**: `021-coding-round` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A coding round is a 006 practice session whose `type` is `coding` (the category is the kind, as in
020): one planned question that has a `coding:` block, an optional `coding:` block in `session.md`
front matter, the code in `sessions/<id>/solution.py|ts`. To avoid a second set of `if (design)`
branches, `createLiveSession` gains a **round seam** (research R1): an optional `Round` that builds
the open and answer messages, decides the turn kind, takes the reply marker, holds phases and adds
its front matter and view; 020's design state becomes `createDesignRound`, the new
`createCodingRound` holds language, code, runs, hints and nudges. Round-specific operations go
through `liveSession.update(fn)` and `liveSession.interject(text)`; `round.finish()` runs the final
evaluation before an ended session is saved.

The runner (`apps/server/src/coding/`) executes the person's code plus a harness in a child process
inside a fresh temp dir with a wall-clock timeout killing the process group, an output cap, memory
limits, a minimal env and no network (Node permission model; Python `-I -S` with an audit hook),
research R2–R3. Python is discovered once (R10). Hints: rungs 1–2 from the file, later rungs through
the `coach` job (R9). The silence nudge is a browser timer plus a server endpoint adding a template
line (R7). Grading gets a `coding` section and returns line comments and a complexity comment; the
report adds Tests, Code comments, Complexity, Hints used and 020's Phase review, and caps the
independence score (R8).

Web: a new `coding/` module (problem panel, hint ladder, code panel with the lazy CodeMirror editor,
test results, read-only code view, silence hook), `practice/CodingLayout.tsx`, 020's
`PhaseTracker` generalized (R6) and its interviewer pane extracted for reuse, `feedback/
CodingReview.tsx`, History's final code.

## Technical Context

**Language/Version**: TypeScript strict, Node.js ≥ 22 (25.2.1 on the machine); Python ≥ 3.8 for
Python solutions (3.14 here)

**Primary Dependencies**: existing plus `codemirror`, `@codemirror/lang-python`,
`@codemirror/lang-javascript`, `@codemirror/commands`, `@codemirror/state`, `@codemirror/view`
(MIT) in `apps/web` only

**Storage**: session folder: `session.md` front matter `coding:`, `solution.py`, `solution.ts`;
feedback front matter `coding:`; read-only `config/coding.yaml`

**Testing**: Vitest (runner with real tiny Python/Node programs and 1–1.5 s timeouts; coding round,
prompts and routes with a fake runner and FakeProvider; web components with the editor mocked), one
headless Playwright journey, gate screenshots

**Target Platform**: local web app (127.0.0.1), Linux/macOS (Windows best effort: no process groups)

**Project Type**: web application (npm workspaces)

**Performance Goals**: a seed problem's examples run in < 1 s; runner unit tests < 10 s total

**Constraints**: runs ≤ 5 s wall clock, ≤ 64 KB output; editor code never in the main chunk; full
suite < 300 s

**Scale/Scope**: one problem per session; 7 seed problems; code ≤ 100,000 chars

## Constitution Check

| Principle | Check |
|-----------|-------|
| I Spec-first | specify → clarify (D-343–D-347) → plan → tasks → analyze → implement → converge → review |
| II TDD, fast | Tests first per phase; runner tests run real tiny programs with low timeouts; FakeProvider and a fake runner elsewhere; one E2E journey |
| III Headless E2E | One headless journey typing into the real editor with `insertText` |
| IV Files | Coding state in YAML front matter; problems in question files; prompts are files; config YAML. Solution files are plain source files (see Complexity Tracking, D-349) |
| V Providers | Interviewer, coach (hints) and grader jobs only; code and results go to the configured provider like transcripts; the runner is local |
| VI Suggestions | Phase suggestions as in 020; tailored hints are shown as the coach's text |
| VII UI | Labelled regions, results in a status region, Escape-then-Tab out of the editor, stacks at 360 px |
| VIII Modules | `coding/` server module (runner, problems, python discovery) behind `coding/index.ts`; `practice/codingRound.ts`; web `coding/` module; only `coding/editor/` imports CodeMirror |
| IX Review | analyze, code-review, converge |

Gate: passes with the items below. Post-design re-check: passes.

## Project Structure

### Documentation (this feature)

```text
specs/021-coding-round/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── checklists/requirements.md
└── contracts/  api.md  files.md  ui.md
```

### Source Code (repository root)

```text
packages/shared/src/
  phases.ts (+ test)          generic phase budgets, usage, states (from design.ts)
  design.ts                   on top of phases.ts (API unchanged)
  coding.ts (+ test)          languages, problem schema, phases, run results, front matter, view, requests
  content.ts / contentApi.ts  question `coding` block
  practiceApi.ts / sessionFile.ts / feedback.ts   coding view, front matter, grade and report
apps/server/src/coding/
  runner.ts (+ test)          sandboxed child process, timeout, caps, protocol parsing
  harness/harness.py, harness.mjs
  python.ts (+ test)          Python discovery
  config.ts (+ test)          config/coding.yaml
  display.ts                  value display, results summary text
  index.ts
apps/server/src/practice/
  round.ts                    the Round interface
  designRound.ts              020's design state + prompts as a Round
  codingRound.ts (+ test)     coding state, run, hints, nudges, finish
  codingPrompts.ts (+ test)
  liveSession.ts / service.ts / store.ts / sessionView.ts / selection.ts / steps.ts
apps/server/src/routes/practice.ts (+ practiceCoding.test.ts), routes/coding.ts
apps/server/src/feedback/codingReview.ts (+ test), graderPrompts.ts, service.ts, feedbackFile.ts
prompts/interviewer/coding*.md, prompts/coach/coding-hint.md, prompts/grader/coding.md
content/rubrics/coding.yaml, content/questions/coding/** (coding blocks), config/coding.yaml
apps/web/src/coding/
  editor/CodeMirrorEditor.tsx  LazyEditor.tsx  CodePanel.tsx  TestResults.tsx  HintLadder.tsx
  ProblemPanel.tsx  CodeView.tsx  useCodeDraft.ts  silence.ts  useSilence.ts  api.ts  index.ts
apps/web/src/practice/CodingLayout.tsx, InterviewerPane.tsx, LiveSessionScreen.tsx, setupForm.ts
apps/web/src/design/PhaseTracker.tsx (generic props)
apps/web/src/feedback/CodingReview.tsx, apps/web/src/history/SessionScreen.tsx
e2e/coding.spec.ts, e2e/fixtures/ai-script.yaml, e2e/fixtures/library/sessions/<coding fixture>,
e2e/screenshots/screens.ts
```

**Structure Decision**: the existing layout; one new server module (`coding/`, the runner) and one
web module (`coding/`).

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|------|------------|--------------------------------------|
| `solution.py` / `solution.ts` are source files, not Markdown/YAML (constitution IV) | Code's natural format: runnable, diffable, opens in any editor | Code inside Markdown fences would need extraction for every run and edit (D-349) |
| The round seam refactors 020's design wiring | Two round kinds share 006's state machine without branching on each | More `if` branches would push `liveSession.ts` past 500 lines (D-348) |
| Harness files in Python and JavaScript in `apps/server/src/coding/harness/` | They run inside the child process in the person's language | Generating them from strings would hide code in literals |
| The runner's `run` function (~40 lines) | Spawn, timers, caps and cleanup belong together for correctness | Splitting the lifecycle across functions makes the kill/cleanup paths harder to verify |
| The coding round's `run` uses a per-session busy flag separate from the interviewer's | Runs and interviewer turns may overlap (the person runs code while the interviewer replies) | One busy flag would block Run during every reply |
