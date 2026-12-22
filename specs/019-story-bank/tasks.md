# Tasks: Story bank (019)

**Input**: specs/019-story-bank/ (plan.md, spec.md, research.md, data-model.md, contracts/)
**Tests**: required (constitution II, TDD): test tasks come first in each phase and must fail
before the implementation task that follows them. E2E is headless Playwright with the fake AI.

## Phase 1: Setup

- [X] T001 [P] Add prompt `prompts/interviewer/story-context.md` (job interviewer, variables `title`, `competencies`: a story rehearsal, ask the question as given and ask the candidate to tell their story in under two minutes, at most one short follow-up, only about a missing part) and add the `story_context` variable to `prompts/interviewer/system.md` (front matter and a `{{story_context}}` line after `{{role_context}}`)
- [X] T002 [P] Add the `story` variable to `prompts/grader/session.md` and a "Story rehearsal" paragraph to `prompts/grader/system.md` (when a "# Story rehearsal" section is given, answer `storyPoints` with one entry per numbered key point: landed true/false and a short note; otherwise omit it)
- [X] T003 [P] Add `story-candidate` guidance to `prompts/extraction/inbox-system.md` (only for personal documents about the candidate's own work; their words; null parts when unsupported; competencies only from the list) and the `competencies` variable to `prompts/extraction/inbox-item.md`

## Phase 2: Foundational (blocks every story)

- [X] T004 Write failing tests `packages/shared/src/stories.test.ts`: StoryFrontMatter parse (limits, unique lists, strength 1-5, `last_rehearsed` day, defaults) and field paths in errors; `parseStoryBody` (case-insensitive headings, notes before the first heading, other headings kept inside the part, missing parts empty) and `renderStoryBody` round trip; StoryInput refusal when title blank or every part and notes blank (data-model.md Story.title, Story.situation, Story.task, Story.action, Story.result, Story.notes, Story.competencies, Story.tracks, Story.roles, Story.metrics, Story.strength, Story.lastRehearsed, Story.source, Story.sourceRef, Story.draft)
- [X] T005 Implement `packages/shared/src/stories.ts` (STORY_LIMITS, StoryFrontMatterSchema, StorySchema, StoryInputSchema, parseStoryBody, renderStoryBody, competencyId) and `packages/shared/src/storiesApi.ts` (StoryBankView, StoryView, StoryDraft, FitList, RehearseResult, StrengthRequest per contracts/api.md); re-export from `packages/shared/src/index.ts`
- [X] T006 Write failing tests `apps/server/src/stories/storyFile.test.ts` (read valid → Story; invalid → issue with file and field; unknown keys kept on render; render writes front matter in a fixed order and the four sections) and `apps/server/src/stories/storyIndex.test.ts` (lists top-level `*.md`, skips hidden, re-reads only changed files, drops removed ones)
- [X] T007 Implement `apps/server/src/stories/storyFile.ts` and `storyIndex.ts` (stat-checked like `roles/roleIndex.ts`)

## Phase 3: User Story 1 - Write and keep STAR stories as files (P1) 🎯 MVP

**Goal**: New story → file in `stories/`; list; edit; delete; hand edits show.
**Independent test**: create through the editor, find the file, hand-edit it, reload and see it.

- [X] T008 [US1] Write failing tests `apps/server/src/stories/service.test.ts` (temp library, fixed clock): create writes `stories/<slug>.md` with created/updated (slug from title, numbered on collision, `new` reserved; data-model.md Story.slug); update keeps the slug when the title changes, clears draft, keeps unknown keys; remove deletes; no library → 409; list returns stories sorted by title and issues; hand edit visible on next list; setStrength; markRehearsed sets `last_rehearsed` (data-model.md Story.created, Story.updated, Story.strength, Story.lastRehearsed)
- [X] T009 [US1] Implement `apps/server/src/stories/service.ts` and `index.ts` (createStoryService({ content, roles, now, facts? }): list, get, create, update, remove, setStrength, markRehearsed, createDraft, removeDraft; one write queue; `writableLibrary`, `writeFileAtomic`)
- [X] T010 [US1] Write failing route tests `apps/server/src/routes/stories.test.ts` for GET/POST/PUT/DELETE `/api/stories` and `/api/stories/:slug`, PUT strength (422 fields, 404, 409 no library); implement `apps/server/src/routes/stories.ts` and wire stories in `apps/server/src/app.ts` (created after roles, before practice)
- [X] T011 [P] [US1] Write failing tests `packages/shared/src/stories.test.ts` for `storyHint` (words, target 300, missing parts, quantified by metric or digit in result; data-model.md Hint)
- [X] T012 [US1] Implement `storyHint` in `packages/shared/src/stories.ts`
- [X] T013 [P] [US1] Write failing web tests `apps/web/src/stories/StoryScreen.test.tsx`: new story form fields and labels, live hint, Save posts and shows "Saved", edit loads and PUTs, Delete confirms, validation errors shown per field, Rehearse disabled with unsaved changes (contracts/ui.md)
- [X] T014 [US1] Implement `apps/web/src/stories/{api.ts,StoryForm.tsx,StoryHint.tsx,StoryScreen.tsx,index.ts}`; routes `/story-bank/new` and `/story-bank/:slug` in `apps/web/src/App.tsx`; mark the Story bank destination built (`milestone: null`) in `apps/web/src/shell/destinations.ts`

## Phase 4: User Story 2 - See coverage and gaps (P1)

**Goal**: the matrix with strong/partial cells, counts, gaps and weak competencies; filters.
**Independent test**: three known stories → exact cells, counts, gaps, same on every load.

- [X] T015 [US2] Write failing unit tests in `packages/shared/src/stories.test.ts` for `competenciesOf` (taxonomy order, behavioral then people-management, values of active roles only, dedupe, value id colliding with a subcategory merges) and `storyFit` / `coverageOf` (strong rule, partial for draft, missing part, no number, strength 2; counts; covered/weak/gap; unknown competency ignored; deterministic) (data-model.md Competency, Fit and coverage)
- [X] T016 [US2] Implement `competenciesOf`, `storyFit`, `coverageOf` in `packages/shared/src/stories.ts`; the bank view returns competencies and roles (`apps/server/src/stories/service.ts`)
- [X] T017 [P] [US2] Write failing web tests `apps/web/src/stories/StoryBankScreen.test.tsx` and `filters.test.ts`: empty bank lists every competency missing; matrix cells have "strong fit"/"partial fit" text; Coverage row counts; Missing and Weak lines; filters in the address narrow list and matrix; IC hides people-management columns; role filter shows only that role's values; issues listed; no library message
- [X] T018 [US2] Implement `apps/web/src/stories/{StoryBankScreen.tsx,CoverageMatrix.tsx,StoryFilters.tsx,StoryList.tsx,filters.ts}`, route `/story-bank` in `apps/web/src/App.tsx`, matrix styles in `apps/web/src/styles/base.css` (horizontal scroll inside the card at 360 px)

## Phase 5: User Story 3 - Save a mock answer as a story (P1)

**Independent test**: graded fixture → Save as story → prefilled editor → Save → `source: feedback`.

- [X] T019 [US3] Write failing tests in `packages/shared/src/stories.test.ts` for `draftFromReport` (STAR labels mapped, synonyms, duplicates joined, unmatched points appended to Action with labels, no outline → answers in Situation, competency from a behavioral/people-management subcategory only, track from level, role from setup, a question gone from the library → no competency)
- [X] T020 [US3] Implement `draftFromReport` in `packages/shared/src/stories.ts`; `GET /api/stories/draft` in `apps/server/src/routes/stories.ts` reading `feedback.view` (404 without report or question), with route tests
- [X] T021 [P] [US3] Write failing web tests: `apps/web/src/feedback/QuestionReview.test.tsx` (Save as story link to `/story-bank/new?session=&question=`) and `StoryScreen.test.tsx` (prefill loaded, note "From your answer…", nothing saved until Save, Save posts source feedback and sourceRef)
- [X] T022 [US3] Implement the link in `apps/web/src/feedback/QuestionReview.tsx` and the prefill in `apps/web/src/stories/StoryScreen.tsx`

## Phase 6: User Story 4 - Rehearse a story (P1)

**Independent test**: fake AI rehearsal → report rehearsal panel → Set strength → story updated.

- [X] T023 [US4] Write failing tests: `packages/shared/src/practiceApi.test.ts` / `sessionFile.test.ts` (setup `story`, front matter `story` round trip; data-model.md Rehearsal), `packages/shared/src/feedback.test.ts` (GradeSchema `storyPoints` optional, report `story`; data-model.md Key point and story check), `packages/shared/src/stories.test.ts` (`keyPointsOf`: filled parts then metrics, text cut to 300)
- [X] T024 [US4] Implement the shared changes in `practiceApi.ts` (PracticeSetup.story, SessionView.labels.story), `sessionFile.ts`, `feedback.ts`, `stories.ts` (`keyPointsOf`); `apps/server/src/practice/sessionView.ts` maps `story`; `apps/server/src/history/facts.ts` adds `story`
- [X] T025 [US4] Write failing tests `apps/server/src/stories/rehearsal.test.ts` (question choice by competency order, never practiced first, then id; later types excluded; fallback to behavioral with `fallback: true`; level by single track else default; persona hiring-manager else first general interviewer)
- [X] T026 [US4] Implement `apps/server/src/stories/rehearsal.ts` and `POST /api/stories/:slug/rehearse` (route test: 201 with session, 404 unknown story)
- [X] T027 [US4] Write failing tests in `apps/server/src/practice/` (`liveSession.test.ts` or a new `story.test.ts`): a setup with an unknown story → 422 field story; the system prompt holds the story context only for story sessions; the session file records `story`; ending with an answer calls `markRehearsed(slug, day)`; ending without one does not; a markRehearsed error does not fail the end
- [X] T028 [US4] Implement in `apps/server/src/practice/service.ts` and `interviewerPrompts.ts` (options.stories: Pick<StoryService,'get'|'markRehearsed'>; labels.story)
- [X] T029 [US4] Write failing tests `apps/server/src/feedback/storyPoints.test.ts` and extend `graderPrompts.test.ts` / `service.test.ts`: the request has a "# Story rehearsal" section with numbered key points only for story sessions; `checkStoryPoints` maps landed/missed, drops unknown numbers, fills `null`/"not judged"; the report stores `story`; a gone story → no section, no `story`
- [X] T030 [US4] Implement `apps/server/src/feedback/storyPoints.ts`, the `story` lookup option in `service.ts`, `graderPrompts.ts`, `context.ts`; wire `story` lookup in `apps/server/src/app.ts`; add the fake grader case `when: "# Story rehearsal"` to `e2e/fixtures/ai-script.yaml`
- [X] T031 [P] [US4] Write failing web tests `apps/web/src/feedback/RehearsalPanel.test.tsx` (key points with landed/missed/not judged words; length words vs 300 and spoken seconds vs 2:00; score; Set strength to N calls the API and says "Strength set to N"; gone story: no button) and `StoryScreen.test.tsx` (Rehearse posts and navigates to `/live/<id>`; a fallback rehearsal says "No question for <competency> yet; using a behavioral question." on the live screen; rehearsal stats line) and the live banner in `apps/web/src/practice/LiveSessionScreen.test.tsx`
- [X] T032 [US4] Implement `apps/web/src/feedback/RehearsalPanel.tsx` (shown in `FeedbackScreen.tsx`), Rehearse in `apps/web/src/stories/StoryScreen.tsx`, the "Rehearsing" line (and the fallback note passed in navigation state) in `apps/web/src/practice/SessionHeader.tsx`, rehearsal stats in the story view (`apps/server/src/stories/service.ts` via the `facts` getter wired in `app.ts`)
- [X] T033 [US4] Write E2E `e2e/story-bank.spec.ts` (headless): graded fixture report → Save as story → edit (add a metric and all parts) → Save → Story bank matrix shows ● and the competency leaves Missing → Rehearse → answer → end → report rehearsal panel → Set strength → story shows today's last rehearsed and the strength

## Phase 7: User Story 5 - Story candidates from the inbox (P2)

**Independent test**: fake extraction → story candidate → Apply → Draft in the bank → Undo → gone.

- [X] T034 [US5] Write failing tests `packages/shared/src/inbox.test.ts` (kind `story-candidate` in AI answer and file round trip, nullable parts, at most 6 competencies; data-model.md Inbox suggestion story-candidate) and `apps/server/src/inbox/extraction.test.ts` (request lists competencies; unknown competency ids dropped)
- [X] T035 [US5] Implement the kind in `packages/shared/src/inbox.ts` and the request/check in `apps/server/src/inbox/extraction.ts`
- [X] T036 [US5] Write failing tests in `apps/server/src/inbox/service.test.ts` and `changeLog.test.ts`: Apply writes a draft story (`draft`, `source: inbox`, `source_ref` the item) and a change line with `story` and empty role; Undo removes it and logs; Undo after an edit → 409 changed_since; Undo with the file gone → logged, suggestion pending; `changes()` lists it with no role name; plus `apps/server/src/stories/service.test.ts` for createDraft/removeDraft
- [X] T037 [US5] Implement in `apps/server/src/inbox/service.ts`, `changeLog.ts` (role optional, `story`), `apps/server/src/stories/service.ts`; inbox gets `stories` in `app.ts`; add an extraction fake case with a story candidate to `e2e/fixtures/ai-script.yaml`
- [X] T038 [P] [US5] Write failing web tests `apps/web/src/inbox/InboxScreen.test.tsx` (story candidate row text, Apply, "Open in Story bank"; no Edit for story candidates) and implement `apps/web/src/inbox/SuggestionRow.tsx` / `format.ts`; Draft tag and draft note in the story screens
- [X] T039 [US5] Write E2E `e2e/story-inbox.spec.ts` (headless): paste a review → Extract → story candidate → Apply → Story bank lists the Draft → Inbox Undo → the draft is gone and the suggestion pending

## Phase 8: User Story 6 - Stories everywhere they help (P2)

- [X] T040 [P] [US6] Write failing tests for `storiesThatFit` in `packages/shared/src/stories.test.ts` (subcategory or shared tag; strong first, newest rehearsed, title) and route `GET /api/stories/fit`; implement in `stories.ts` and `apps/server/src/routes/stories.ts`
- [X] T041 [P] [US6] Write failing web test in `apps/web/src/questionBank/QuestionDetailScreen.test.tsx` (Stories that fit list and empty state) and implement `apps/web/src/stories/StoriesThatFit.tsx` replacing the placeholder in `QuestionDetailScreen.tsx`
- [X] T042 [P] [US6] Write failing tests in `packages/shared/src/coach.test.ts` (sources.stories default false; defaults per mode) and `apps/server/src/coach/context.test.ts` (Story bank section within 3,000 characters, newest rehearsed first, off → nothing sent; data-model.md Coach) ; implement in `coach.ts`, `apps/server/src/coach/context.ts`, `sources.ts`, `service.ts`, wire stories into the coach in `app.ts`
- [X] T043 [P] [US6] Write failing web test in `apps/web/src/coach/CoachScreen.test.tsx` (Story bank toggle enabled and sent) and implement `apps/web/src/coach/ContextPanel.tsx`
- [X] T044 [P] [US6] Write failing tests `packages/shared/src/plan.test.ts` (item `story` optional entity id; data-model.md Plan item) and `apps/web/src/plan/links.test.ts` (story items link to the story or the bank); implement in `plan.ts`, `planApi.ts`, the plan view pass-through and `apps/web/src/plan/PlanItemRow.tsx` / `links.ts`
- [X] T045 [US6] Write failing tests `apps/server/src/picks/candidates.test.ts` and `score.test.ts` (stale story candidate: never 10, days rule; gap candidate 8; base 25; start paths; drafts ignored; data-model.md Picks) and `reasons.test.ts` (template reasons); implement `PICK_SOURCES`/`PICK_PARTS`/`PickView.start` in `packages/shared/src/picks.ts`, candidates/score/reasons/view/basis in `apps/server/src/picks/`, wire stories in `app.ts`, and `apps/web/src/picks/PickCard.tsx` Start uses `start`

## Phase 9: Polish

- [X] T046 Add `e2e/fixtures/story-library/` (three stories, a rehearsal session with a graded report holding `story`), seed it in `playwright.screenshots.config.ts`, and add story bank, story editor and rehearsal shots in `e2e/screenshots/screens.ts`
- [X] T047 [P] Update `docs/architecture.md` (Stories module paragraph) and the a11y E2E list in `e2e/a11y.spec.ts` with `/story-bank` and `/story-bank/new`
- [X] T048 Run `npm run test:all` (green, no skips, < 300 s), lint and typecheck

## Dependencies

- Phase 1 and 2 first. US1 (Phase 3) before US2-US6 (they read stories through the service).
- US2 needs only US1. US3 needs US1 (editor). US4 needs US1 (and uses US3 in its E2E). US5 needs US1.
  US6 needs US2 (fit, coverage) and US1.
- Within a phase: test task → implementation task.

## Parallel examples

- Phase 1: T001, T002, T003 together.
- US1: T011 and T013 while T008-T010 run.
- US6: T040-T044 touch different modules and can run in parallel; T045 after T016.

## Implementation strategy

MVP = Phases 1-4 (stories as files, editor, coverage). Then US3 and US4 (the main E2E journey),
then US5, US6 and polish.

## Phase 10: Convergence

- [X] T049 In `apps/web/src/stories/RehearsalPanel.tsx`, read the story and, when it is gone, say "This story is no longer in your bank" and offer no Set strength, with a test, per Edge case "story deleted while the session runs" (partial)
- [X] T050 In `apps/web/src/stories/storyForm.ts` `hintLines`, warn "Add a number to the result or a metric" whenever any part is filled and neither the result nor the metrics hold a number, with a test, per FR-009 (partial)
- [X] T051 In `hintLines`, add "Tag at least one competency" when the story has none and any part is filled, with a test, per Edge case "a story with no competency" (partial)
