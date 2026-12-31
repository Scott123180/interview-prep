# Implementation Plan: System design round in one window

**Branch**: `037-system-design-workspace` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Put the system design round (020) on 036's coding workspace. The workspace's right side becomes
two named areas instead of the fixed "Code" and "Test results": coding passes code and tests,
design passes the canvas ("Diagram") and a notes pane ("Notes", built on the workspace's `Console`
with Notes and "What the interviewer sees" tabs and the save state as its summary line). The round
reuses `RoundHeader` (measured with `useHeaderFit`), `InterviewerDock` with the compact voice row,
the narrow tab bar and the splitters. No server, file, prompt or contract change.

## Technical Context

**Language/Version**: TypeScript strict, React 19

**Primary Dependencies**: Vite + React, Excalidraw (lazy, unchanged); no new dependency

**Storage**: none new; design split sizes in `localStorage` (`interview-prep.workspace.design`, D-564)

**Testing**: Vitest component tests in jsdom (Excalidraw stubbed, as 020); Playwright headless
E2E for the 020 journey on the new layout plus a fit test at nine widths (spill, page height,
answer box fully in view, canvas size, narrow tabs)

**Target Platform**: local web app on 127.0.0.1

**Project Type**: web application (apps/web only)

**Performance Goals**: no page scroll from 360 × 640 up; canvas ≥ 700 × 450 at 1280 × 800; full
suite stays under 300 s

**Constraints**: constitution I-IX; M11 gate lessons (D-575): header measured, compact dock, whole
answer box in view, e2e fails on anything past the header edge, screenshots wait for lazy content

**Scale/Scope**: one screen reworked (`/live/:id` for design sessions); the workspace generalized

## Constitution Check

| Principle | Check |
|---|---|
| I Spec-first | Wireframe updated first (FR-013); clarifications D-578 to D-582 logged |
| II TDD, fast | Component tests for the new layout written first (they fail on the old page); one extra E2E fit test; no sleeps |
| III Headless E2E | `e2e/system-design.spec.ts` updated and extended; screenshots `live-system-design` and `live-system-design-narrow` |
| IV Files | No storage change |
| V Provider interface | No AI change |
| VI Suggestions | No inference change |
| VII Simple, accessible | One primary action (Send answer / the mic); labelled regions, separators, tabs; F6; 360 px layout; axe in the E2E |
| VIII Small modules | `practice/DesignLayout.tsx` imports `design/` and `coding/workspace/` through their `index.ts`; functions ≤ 30 lines except the layout components' JSX (as 036's `CodingLayout`) |
| IX Review | analyze, code-review, converge |

Result: pass.

## Design

### Workspace generalization (`apps/web/src/coding/workspace/`)

- `WorkspaceProps`: `code` / `console` / `consoleOpen` become `main: WorkspaceArea` and
  `lower: WorkspaceArea & { open: boolean }`, where `WorkspaceArea = { area: string; label: string;
  node: ReactNode }`. Region names and the separators' names come from the labels ("Resize problem
  and code" / "Resize code and test results" for coding, "Resize problem and diagram" / "Resize
  diagram and notes" for design). The narrow layout starts on `main.area`.
- `WorkspaceKind` gains `design`; sizes stored per kind (start 38 / 30, same limits).
- CSS: the one-column rules add the `diagram` and `notes` areas; canvas and notes fill their panes.
- Callers updated: `practice/CodingLayout.tsx`, `solo/SoloScreen.tsx`.

### The round (`apps/web/src/practice/DesignLayout.tsx`, rewritten)

- `Workspace label="System design round" areas=[Problem, Diagram, Notes, Interviewer]`.
- Header: `RoundHeader` with `design.phases`, `beforeEnd = board.flush`.
- Left: `Tabs` Problem / Transcript; Problem = `DesignProblem` (title, opening turn, suggested
  times); Transcript = `Conversation`.
- Dock: `InterviewerDock` (no silence tag; Move on from `design.suggested`), then the answer area
  (sending flushes the board first) or the ending card.
- Main: `DiagramPanel` (now pane-filling: loading line, canvas, failure alert for a failed save).
- Lower: `Console` with tabs Notes (`NotesPanel`, now controlled; the text lives in the layout so
  switching tabs loses nothing) and "What the interviewer sees" (`board.diagram`), summary = save
  state ("Not saved" when failed), Hide/Show.
- Shortcuts list: Space, Ctrl+Shift+M, F6, ?.

### Other changes

- `LiveSessionScreen.tsx`: design rounds get the round controls and the compact voice row.
- `voice/VoicePanel.tsx`: Space inside `.excalidraw` is the canvas's (D-582).
- Removed: `design/PhaseTracker.tsx`, `practice/InterviewerPane.tsx` and their CSS (unused now).
- `e2e/screenshots/screens.ts`: the design shot waits for the canvas; a narrow shot added.

## Project Structure

```text
apps/web/src/coding/workspace/{Workspace.tsx,splitter.ts,index.ts}
apps/web/src/practice/{DesignLayout.tsx,DesignLayout.test.tsx,DesignProblem.tsx,CodingLayout.tsx,LiveSessionScreen.tsx}
apps/web/src/design/{DiagramPanel.tsx,NotesPanel.tsx,index.ts}
apps/web/src/solo/SoloScreen.tsx
apps/web/src/voice/VoicePanel.tsx
apps/web/src/styles/base.css
e2e/system-design.spec.ts, e2e/screenshots/screens.ts
docs/wireframes/{index.html,README.md}, docs/architecture.md
```

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| `DesignLayout` over 30 lines (JSX of one workspace) | It wires the workspace slots, like `CodingLayout` (036) | Splitting each slot into its own component would only move props around |
