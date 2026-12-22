---
description: "Task list for 020 system design round"
---

# Tasks: System design round

**Input**: Design documents from `specs/020-system-design-round/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: TDD is required by the constitution (II): in each phase the test tasks come first and
must fail before the implementation. E2E is one headless Playwright journey.

## Phase 1: Setup

- [x] T001 Add `@excalidraw/excalidraw@0.18.1` to `apps/web/package.json` (done at install), record the baseline bundle (706 kB / 206 kB gzip) in research.md R8
- [x] T002 Vite: `optimizeDeps.include` for Excalidraw and the fonts plugin serving `/excalidraw-assets/fonts/**` from `node_modules/@excalidraw/excalidraw/dist/prod/fonts` in dev and copying them in builds, in `apps/web/excalidrawAssets.ts` and `apps/web/vite.config.ts` (research R1)

## Phase 2: Foundational (blocks every story)

- [x] T003 [P] Tests for phases: budgets scaled to minutes and the 45-minute base for question counts (data-model.md DesignPhase, `phaseBudgetsMs`), usage from a timeline with the last segment to now (data-model.md PhaseTimelineEntry.at_ms), states current/done/skipped/upcoming (data-model.md DesignPhaseView.state), `nextPhase`, in `packages/shared/src/design.test.ts`
- [x] T004 [P] Tests for the serializer with fixture scenes in `packages/shared/src/diagramText.fixtures.ts`: empty; bound labels; text on top of a box; bound arrow with label; unbound end snapped to the nearest shape; unconnected end; both ends unconnected counted; dashed, two-headed, headless and reversed arrows; frames and groups as boundaries; group name text not a note; duplicate labels; unlabeled shapes named only when connected; deleted elements ignored; images counted; malformed elements skipped; caps on lists and on 4,000 characters; determinism, in `packages/shared/src/diagramText.test.ts`
- [x] T005 Implement `packages/shared/src/design.ts`: `DESIGN_TYPE`, `DESIGN_PHASES` (data-model.md DesignPhase.id, DesignPhase.name, DesignPhase.base minutes), `phaseBudgetsMs`, `phaseUsage`, `designPhases`, `nextPhase`; schemas `DesignPhaseIdSchema`, `DesignFrontMatterSchema` (data-model.md DesignFrontMatter.phase, .timeline min 1, .diagram default '', .snapshots default []), `DesignViewSchema` (data-model.md DesignView.suggested nullable), `SceneElementSchema`/`SceneSchema` (data-model.md Scene.elements ≤ 5,000, id and type strings), `DesignSaveRequestSchema` (data-model.md DesignSaveRequest.notes ≤ 100,000, at least one key), `DesignSavedSchema`, `PhaseRequestSchema`, `DiagramViewSchema`; export from `packages/shared/src/index.ts`
- [x] T006 Implement `serializeDiagram` in `packages/shared/src/diagramText.ts` (research R2)
- [x] T007 Shared session shapes: remove `system-design` from `LATER_TYPES`, add optional `design: DesignViewSchema` to `SessionViewSchema` in `packages/shared/src/practiceApi.ts`; optional `design: DesignFrontMatterSchema` in `SessionFrontMatterSchema` in `packages/shared/src/sessionFile.ts`, with a round-trip test in `packages/shared/src/sessionFile.test.ts`; update tests that expected system design to be refused or disabled (`apps/server/src/practice/*.test.ts`, `apps/server/src/routes/practice.test.ts`, `apps/web/src/practice/PracticeScreen.test.tsx`, `apps/web/src/questionBank/*.test.tsx`, picks/roles tests as they fail)

## Phase 3: User Story 1 - Live round with a real diagram (P1) — MVP

**Goal**: start a system design session, draw, and have the interviewer receive the diagram text and
notes only when changed. **Independent test**: E2E journey part 1 and the server design tests.

### Tests (first)

- [x] T008 [P] [US1] Tests for the live design state: initial phase and timeline, board parts included only when their hash changed, full board on demand, snapshot per answer only when the text changed, refuse saves once ended, front matter and view shapes (data-model.md DesignFrontMatter.snapshots), in `apps/server/src/practice/design.test.ts`
- [x] T009 [P] [US1] Tests for system design prompts: system prompt names the phases and timeboxes and the role context; open names the question and the first phase; the answer message holds the phase line, the board only when given, and the instruction, in `apps/server/src/practice/designPrompts.test.ts`
- [x] T010 [P] [US1] Tests for design steps and kinds (`designStep`, `designTurnKind`) and the `NEXT_PHASE` marker in `apps/server/src/practice/steps.test.ts` and `apps/server/src/practice/markers.test.ts`
- [x] T011 [P] [US1] Live session tests: a design session plans one question, uses `interviewer/system-design`, sends the board on the first answer after a save and not on the next, keeps `followUpsAsked` at 0, a restarted conversation gets the full board, the file has `design:` and `notes.md`/`diagram.excalidraw` are written, in `apps/server/src/practice/liveSession.test.ts` (or a new `designSession.test.ts`)
- [x] T012 [P] [US1] Route tests: POST /sessions with system design returns `design`; PUT /sessions/:id/design (scene, notes, both, neither 400, too many elements 400, over 2 MB 413, ended 409, not design 409); GET /sessions/:id/diagram (none, saved, invalid file), in `apps/server/src/routes/practice.test.ts`
- [x] T013 [P] [US1] Fake provider echo test: `{{line:Components:}}` is replaced by the rest of the message's first line starting with that prefix, in `apps/server/src/ai/fake/provider.test.ts`
- [x] T014 [P] [US1] Web tests with the canvas module mocked: `useDesignBoard` debounced save and flush-before-send, DesignLayout renders question, phases, diagram, notes, interviewer pane with Show transcript, "What the interviewer sees" text, in `apps/web/src/design/useDesignBoard.test.tsx` and `apps/web/src/practice/DesignLayout.test.tsx`

### Implementation

- [x] T015 [US1] Prompts: `prompts/interviewer/system-design.md`, `design-open.md`, `design-answer.md`, `design-phase.md`, `design-diagram.md`, `design-notes.md`, `design-step.md`, `design-step-over.md`, `design-step-wrap-up.md` (contracts/files.md Prompts)
- [x] T016 [US1] `apps/server/src/practice/design.ts` (live design state) and `apps/server/src/practice/designPrompts.ts`
- [x] T017 [US1] Steps and markers: `designStep`, `designTurnKind` in `apps/server/src/practice/steps.ts`; `NEXT_PHASE` in `apps/server/src/practice/markers.ts`
- [x] T018 [US1] Store: `writeDiagram`, `writeNotes`, `readDiagram` (validated, issue names `diagram.excalidraw` and the field) and notes read in `apps/server/src/practice/store.ts`
- [x] T019 [US1] Live session wiring in `apps/server/src/practice/liveSession.ts` (design front matter and view, design prepare/kind/resume, `saveDesign`, `setPhase`) and service wiring in `apps/server/src/practice/service.ts` (one question via `apps/server/src/practice/selection.ts`, design system prompt, `saveDesign`, `setPhase`, `diagram`); `apps/server/src/practice/sessionView.ts` reads `design` and notes for files
- [x] T020 [US1] Routes PUT design (2 MB body limit), POST phase, GET diagram in `apps/server/src/routes/practice.ts`
- [x] T021 [US1] Fake provider `{{line:<prefix>}}` echo in `apps/server/src/ai/fake/provider.ts`
- [x] T022 [US1] Web design module: `apps/web/src/design/canvas/assetPath.ts`, `canvas/ExcalidrawCanvas.tsx` (UI options off, dev hook `window.__designCanvas`), `LazyCanvas.tsx`, `api.ts`, `useDesignBoard.ts`, `DiagramPanel.tsx` (save status, "What the interviewer sees"), `NotesPanel.tsx`, `index.ts`
- [x] T023 [US1] `apps/web/src/practice/DesignLayout.tsx` and the branch in `apps/web/src/practice/LiveSessionScreen.tsx` (send waits for the board flush; SessionHeader shows the phase); styles in `apps/web/src/styles/`
- [x] T024 [US1] Practice setup: System design enabled; choosing it sets 45 min when a question count is chosen, in `apps/web/src/practice/setupForm.ts` (+ test) and `SetupForm.tsx`; Practice this question for system design in `apps/web/src/questionBank/QuestionDetailScreen.tsx`

## Phase 4: User Story 2 - Phases, timeboxes, timers (P1)

**Independent test**: advancing phases updates the tracker, the file timeline and the next message.

### Tests (first)

- [x] T025 [P] [US2] Server tests: `setPhase` records `at_ms` with pauses excluded, clears the suggestion, same phase is a no-op; `[[NEXT_PHASE]]` sets `suggested` (none after Wrap-up); over-time phase uses `design-step-over`, Wrap-up allows `[[END]]`, time up closes; POST /sessions/:id/phase errors, in `apps/server/src/practice/design.test.ts`, `liveSession.test.ts`, `apps/server/src/routes/practice.test.ts`
- [x] T026 [P] [US2] Web tests: `phaseClock` ticks only the current phase while active and not paused; PhaseTracker names state and time, Next phase, clicking a phase, suggestion with Move on, in `apps/web/src/design/phaseClock.test.ts` and `apps/web/src/design/PhaseTracker.test.tsx`

### Implementation

- [x] T027 [US2] `apps/web/src/design/phaseClock.ts`, `apps/web/src/design/PhaseTracker.tsx`, wired into DesignLayout with `setPhase` from `apps/web/src/design/api.ts`

## Phase 5: User Story 3 - Notes panel (P2)

- [x] T028 [P] [US3] Test: NotesPanel autosaves, shows Saved and the "Sent to the interviewer and the grader" hint, in `apps/web/src/design/NotesPanel.test.tsx`
- [x] T029 [US3] NotesPanel through `useDesignBoard` (notes in the same save) in `apps/web/src/design/NotesPanel.tsx`

## Phase 6: User Story 4 - Design rubric and design review (P1)

### Tests (first)

- [x] T030 [P] [US4] Tests: system design sessions choose `system-design` rubric; grading context holds `design` (diagram, notes, phases); the request renders `prompts/grader/design.md` only for design sessions; `checkDesignReview` builds phases in order with reached/used/budget in seconds and empty comments for missing ones, cuts comments to 300 and at most 6 (data-model.md Grading design.comments); feedback file body has Phase review and Diagram comments, in `apps/server/src/feedback/designReview.test.ts`, `context.test.ts`, `graderPrompts.test.ts`, `feedbackFile.test.ts`, `rubricChoice.test.ts`
- [x] T031 [P] [US4] Content test: the seeded system design rubric loads with seven dimensions and an expectation for each of the eight levels, in `apps/server/src/content/*.test.ts` (existing seed content test)
- [x] T032 [P] [US4] Web test: the feedback screen shows Phase review rows ("Not reached") and Diagram comments for a design report, in `apps/web/src/feedback/DesignReview.test.tsx`

### Implementation

- [x] T033 [US4] `content/rubrics/system-design.yaml` (data-model.md Rubric.categories, Rubric.dimensions with expectations for all eight levels)
- [x] T034 [US4] Shared: `GradeSchema.phases` (data-model.md Grading GradeSchema.phases, ≤ 7), `GradeSchema.diagramComments` (data-model.md Grading GradeSchema.diagramComments, ≤ 6), report `design` (data-model.md Grading design.phases with budget/used in whole seconds, design.comments ≤ 6 each ≤ 300 characters) in `packages/shared/src/feedback.ts`
- [x] T035 [US4] Server: `apps/server/src/feedback/designReview.ts`, `context.ts` (design), `graderPrompts.ts` (`design` variable), `service.ts` (report design), `feedbackFile.ts` (body sections); prompts `prompts/grader/design.md`, `prompts/grader/session.md`, `prompts/grader/system.md`
- [x] T036 [US4] Web: `apps/web/src/feedback/DesignReview.tsx` panels in the report screen

## Phase 7: User Story 5 - The final diagram in History (P2)

- [x] T037 [P] [US5] Web test with the canvas mocked: the History session page of a design session shows Diagram (view mode), Diagram as text and Notes, a message for a missing/invalid diagram, and no scratchpad card, in `apps/web/src/history/SessionScreen.test.tsx` and `apps/web/src/design/DiagramView.test.tsx`
- [x] T038 [US5] `apps/web/src/design/DiagramView.tsx` and its use in `apps/web/src/history/SessionScreen.tsx`

## Phase 8: E2E, screenshots, polish

- [x] T039 E2E `e2e/system-design.spec.ts` (headless): Practice → System design → Start → draw two boxes and an arrow through `window.__designCanvas` → answer → interviewer echoes "Client; API server" → second answer → Move on → End → report shows System design rubric, Phase review → History shows the diagram; asserts no request leaves 127.0.0.1 and a font is served from `/excalidraw-assets/fonts/`; plus the fake script conversation `interviewer/system-design` and a `# System design` grader case in `e2e/fixtures/ai-script.yaml`
- [x] T040 Fixture design session with a graded report (`e2e/fixtures/library/sessions/2026-12-15-system-design-staff-engineer/`: session.md, diagram.excalidraw, notes.md, feedback.md) and gate screenshots of the live screen with a fixture diagram and of the report, in `e2e/screenshots/screens.ts`
- [x] T041 Accessibility and 360 px: extend `e2e/a11y.spec.ts` (or the journey) with an axe check of the live system design screen
- [x] T042 Docs: architecture section update in `docs/architecture.md` (020 paragraph), README layout note if needed; bundle impact measured and logged in `docs/decisions.md`
- [ ] T043 Run `npm run test:all` (green, zero skipped, under 300 s)

## Dependencies

Setup → Foundational → US1 → (US2, US3 in parallel) → US4 → US5 → Phase 8. US4 depends on
US1's session design state; US5 on US1's diagram endpoint.

## Parallel examples

- Foundational: T003 and T004 together, then T005/T006.
- US1 tests T008–T014 together; then T015–T018 in parallel, then T019–T024.
- US4: T030–T032 together.

## Implementation strategy

MVP = Phases 1–3 (a live design round with the diagram reaching the interviewer). Then phases,
notes, grading, History, and the E2E journey and screenshots.

## Implementation notes

- T014, T026, T028: the `useDesignBoard`, PhaseTracker and NotesPanel behaviors are tested through the
  live screen in `apps/web/src/practice/DesignLayout.test.tsx` (canvas mocked), with the pure clock in
  `apps/web/src/design/phaseClock.test.ts`; T032 lives in `apps/web/src/feedback/FeedbackScreen.test.tsx`.
- T041: the axe checks of the live design screen and the report are in `e2e/system-design.spec.ts`; the
  360 px layout was checked once by hand (no horizontal overflow).

## Phase 9: Convergence

- [x] T044 Replace Excalidraw's default main menu with a custom one holding only local items (Clear canvas, Find on canvas), so no external links or Help links appear, in `apps/web/src/design/canvas/ExcalidrawCanvas.tsx` per FR-004 (partial)
- [x] T045 Turn Excalidraw's AI tools off (`aiEnabled={false}`), refuse every web embed (`validateEmbeddable={false}`) and hide the Web Embed item of the extra-tools menu, in `apps/web/src/design/canvas/ExcalidrawCanvas.tsx` and `apps/web/src/styles/base.css` per FR-004, FR-006 (partial)
- [x] T046 Hide the Library sidebar trigger (library browsing links to another site) in `apps/web/src/styles/base.css`, and assert in `e2e/system-design.spec.ts` that the canvas shows no Library button and no external links in its menu, per FR-004 (partial)
- [x] T047 Component test: a failed board save shows its error (`role="alert"`) and the answer is still sent, in `apps/web/src/practice/DesignLayout.test.tsx` per Edge case "saving the diagram fails" (partial)
