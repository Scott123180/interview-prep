# Tasks: System design round in one window

**Input**: `specs/037-system-design-workspace/` (spec, plan, research, data-model, quickstart)

Tests come first in each phase (TDD). E2E specs run headless with the fake provider.

## Phase 1: Setup

- [x] T001 Update the wireframe `#live-system-design` section, its NOTES, the v0.5 change box and `docs/wireframes/README.md` to the one-window layout (FR-013)

## Phase 2: Foundational (workspace generalization)

- [x] T002 [P] Add a failing test that design sizes are kept apart from round and solo sizes in `apps/web/src/coding/workspace/splitter.test.ts`
- [x] T003 Add `design` to `WorkspaceKind` in `apps/web/src/coding/workspace/splitter.ts`
- [x] T004 Replace `code` / `console` / `consoleOpen` with named `main` and `lower` areas (labels name the regions and separators; the narrow layout starts on `main`) in `apps/web/src/coding/workspace/Workspace.tsx` and export `WorkspaceArea` from `index.ts`
- [x] T005 Update the callers `apps/web/src/practice/CodingLayout.tsx` and `apps/web/src/solo/SoloScreen.tsx`; run `CodingLayout.test.tsx` and the solo tests unchanged (green)

## Phase 3: User Story 1 - one window (P1)

- [x] T006 [US1] Rewrite `apps/web/src/practice/DesignLayout.test.tsx` for the workspace: regions Problem, Interviewer, Diagram, Notes; separators "Resize problem and diagram" and "Resize diagram and notes"; problem tab with title, opening turn and suggested times; notes tab and "What the interviewer sees" tab keep the typed notes; save state in the notes head; saves before answers and End; failed save alert and retry; read-only after the end (failing first)
- [x] T007 [US1] Make `apps/web/src/design/DiagramPanel.tsx` pane-filling (loading line, canvas, failure alert) and `apps/web/src/design/NotesPanel.tsx` controlled
- [x] T008 [US1] Add `apps/web/src/practice/DesignProblem.tsx` (title, opening turn, suggested times)
- [x] T009 [US1] Rewrite `apps/web/src/practice/DesignLayout.tsx` on `Workspace` with `Console` for the notes and pass the round controls from `apps/web/src/practice/LiveSessionScreen.tsx`
- [x] T010 [US1] CSS in `apps/web/src/styles/base.css`: canvas and notes fill their panes; remove the old design layout, phase list and interviewer card rules

## Phase 4: User Story 2 - header fits (P1)

- [x] T011 [US2] Test in `DesignLayout.test.tsx`: the header shows seven phase pills and the phase menu; a pill click and a menu pick set the phase
- [x] T012 [US2] Use `RoundHeader` (measured by `useHeaderFit`) with `design.phases` in `DesignLayout.tsx`

## Phase 5: User Story 3 - talk without leaving the canvas (P2)

- [x] T013 [US3] Tests: the dock shows the latest turn, Move on, Transcript opens the Transcript tab, the compact voice row (`DesignLayout.test.tsx`); Space on the canvas does not start push to talk while Ctrl+Shift+M does (`apps/web/src/voice/VoicePanel.test.tsx`)
- [x] T014 [US3] `InterviewerDock` in the design layout; `compact` voice for design rounds in `LiveSessionScreen.tsx`; `.excalidraw` ignored for Space in `apps/web/src/voice/VoicePanel.tsx`

## Phase 6: User Story 4 - narrow windows (P2)

- [x] T015 [US4] Narrow CSS for the `diagram` and `notes` areas in `apps/web/src/styles/base.css`

## Phase 7: E2E, screenshots, docs

- [x] T016 Update `e2e/system-design.spec.ts` to the new layout (phase pills, notes tabs) and add a fit test: no spill or overflow past the header at nine widths, no page scroll, the whole answer box in view at 1280 × 800, canvas ≥ 700 × 450, narrow tabs with the answer input pinned and the canvas drawn
- [x] T017 Update `e2e/screenshots/screens.ts`: `live-system-design` waits for the drawn canvas; add `live-system-design-narrow`
- [x] T018 Remove `apps/web/src/design/PhaseTracker.tsx` and `apps/web/src/practice/InterviewerPane.tsx`; update `docs/architecture.md` (Feature 037 as built)
- [x] T019 Run `npm run test:all` (green, no skips, under 300 s) and `npm run screenshots -- M12`; check the design captures at 1280 × 800 and narrow

## Dependencies

Phase 2 before 3-6; T006 before T007-T010; T011 before T012; T013 before T014; T016-T017 after 3-6.

## Analyze (2026-12-31)

No CRITICAL or HIGH findings. MEDIUM, waived: the header's `short` layout (D-583) and the dock and
console-head sizing (D-584) also change the coding round; they came from the 037 captures and are
covered by the coding E2E fit test, so no separate tasks were added. LOW: FR-009's F6 order is
tested in the component test, not E2E (the workspace's F6 is shared with the coding round).

## Converge (2026-12-31)

All FR-001 to FR-013 and SC-001 to SC-004 are built and tested; no tasks appended.
