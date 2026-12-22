# Tasks: Company research (018)

**Input**: specs/018-company-research/ (plan.md, spec.md, research.md, data-model.md, contracts/)
**Tests**: required (constitution II, TDD): test tasks come first in each phase and must fail
before the implementation task that follows them. E2E is headless Playwright with the fake AI.

## Phase 1: Setup

- [X] T001 [P] Add prompts `prompts/research/system.md` (job research: role of the agent, use web search and fetch, cite every finding with the exact page URL, never invent, interview reports are hearsay, answer only with the schema) and `prompts/research/company.md` (variables per contracts/files.md Prompts)
- [X] T002 [P] Add recorded answers `apps/server/src/research/fixtures/answer-ok.json`, `answer-missing-citations.json` (a finding and a value without sources), `answer-bad-url.json` (a `ftp:`/garbage URL and one valid) per data-model.md ResearchAnswer

## Phase 2: Foundational (blocks every story)

- [X] T003 Write failing tests `packages/shared/src/research.test.ts`: ResearchAnswer parses the fixture shape; BriefFrontMatter rejects a source ref not in `sources` with the field path, a duplicate section id, a finding without sources, a bad `accessed` date; suggestion states enum; ResearchEvent union; CompanyValue limits (data-model.md Brief.sources, Brief.sections, Brief.suggestions, CompanyValue.name, CompanyValue.sources)
- [X] T004 Implement `packages/shared/src/research.ts` (constants, ResearchAnswerSchema, BriefFrontMatterSchema, BriefSchema, ResearchViewSchema, ResearchEventSchema, SuggestionActionRequestSchema, CompanyValueSchema, ResearchQuestionsConfirmSchema/ResultSchema) and re-export from `packages/shared/src/index.ts`
- [X] T005 Write failing tests in `packages/shared/src/roles.test.ts` (role file `values` parse/limit; timeline kinds `researched`, `research`) and `packages/shared/src/content.test.ts` (question `source: research`, `verified`, `source_url` http(s) only; persona `source`, `role`, `sources`) and `packages/shared/src/feedback.test.ts` (report `values` optional) (data-model.md CompanyValue, Timeline events, Question front matter, Persona front matter, Feedback report)
- [X] T006 Implement the schema changes in `packages/shared/src/roles.ts` (data-model.md CompanyValue.name, CompanyValue.description, CompanyValue.sources; Timeline events.researched, Timeline events.research), `rolesApi.ts` (`Role.values`), `content.ts` and `contentApi.ts` (data-model.md Question front matter.source, Question front matter.verified, Question front matter.source_url; Persona front matter.source, Persona front matter.role, Persona front matter.sources), `feedback.ts` (data-model.md Feedback report.values); map `source_url`/`verified` in `apps/server/src/content/parse.ts` `toQuestion`; `values` in `apps/server/src/roles/roleFile.ts` (toRole/renderRoleFile), and fix every exhaustive switch (web `roles/format.ts` timeline sentences, question source labels)
- [X] T007 [P] Write failing test in `apps/server/src/ai/claude/command.test.ts`: the research argv has `--tools WebSearch,WebFetch` and `--allowedTools WebSearch,WebFetch` and no other tool names; a non-research argv has `--tools ""` and no `--allowedTools`; then make it pass in `apps/server/src/ai/claude/command.ts` if needed

## Phase 3: User Story 1 - Research a company and read a cited brief (P1) 🎯 MVP

**Goal**: press Research this company → cited brief saved and shown, timeline "Researched".
**Independent test**: fake provider answer → five section cards with citations opening new tabs; file in `roles/<slug>/research/`.

- [X] T008 [P] [US1] Write failing tests `apps/server/src/research/request.test.ts`: the rendered request holds company, title, track name, level name, app level name, job description, today and category names; a role with notes, contacts, links, lesson and timeline sends none of them; "not given" placeholders
- [X] T009 [P] [US1] Write failing tests `apps/server/src/research/answer.test.ts` with the fixtures: sources numbered in first-cited order and de-duplicated (hash ignored); accessed = run date; findings and suggestion items without a usable source dropped and counted (missing citations, malformed URL); limits applied; a section with nothing left kept empty; no finding left → AiFailure invalid_output (data-model.md ResearchAnswer, Brief.dropped, Brief.sources)
- [X] T010 [P] [US1] Write failing tests `apps/server/src/research/briefFile.test.ts`: render → read round trip; body has headings, `[n]` citations and the sources list; invalid front matter → issue naming file and field; `briefFileName(date)`; newest brief chosen by name among matching files, other files ignored
- [X] T011 [US1] Implement `apps/server/src/research/request.ts`, `answer.ts` (data-model.md Constants limits; ResearchAnswer; Brief.dropped, Brief.sources), `briefFile.ts` (data-model.md Brief.sections, Brief.suggestions, Brief.generated_at, Brief.ai)
- [X] T012 [US1] Write failing tests `apps/server/src/research/service.test.ts` (fake provider, temp library, fixed clock): view none; run streams started then done, writes the file, appends `researched`; a second run request while running joins (one fake call); failure streams failure, keeps the earlier brief, view shows the failure; research job called with promptId research/system and timeout 900 s; invalid brief → state invalid with issue; while a run is in progress the view shows `running.startedAt` (spec US1 scenario 6); ageDays and stale (data-model.md ResearchView, Brief.ageDays, Brief.stale)
- [X] T013 [US1] Implement `apps/server/src/research/service.ts` and `index.ts` (createResearchService({ content, ai, roles, importer, writer, collections, now }); timeline events and `values` are written through the role service's existing `applyChange`; data-model.md ResearchView.state, ResearchView.running, ResearchView.failure, ResearchView.research, ResearchView.folder, ResearchView.values)
- [X] T014 [US1] Write failing route tests `apps/server/src/routes/research.test.ts` (GET 200/404, POST NDJSON started/done, failure event); implement `apps/server/src/routes/research.ts` and wire it in `apps/server/src/app.ts`
- [X] T015 [P] [US1] Write failing web tests `apps/web/src/roles/research/ResearchPanel.test.tsx`: empty state with privacy line and model; pressing Research shows "Researching <Company>…" with elapsed time and a disabled button, then the brief; citations are links named "Source n: title" with `target="_blank"`; failure shows alert and Try again; invalid brief alert; dropped line (contracts/ui.md)
- [X] T016 [US1] Implement `apps/web/src/roles/research/{api,format,fixtures,Citations,BriefSections,ResearchPanel}.tsx|ts` and replace the "Coming in M6" placeholder in `apps/web/src/roles/RoleScreen.tsx`; timeline sentence for `researched` in `apps/web/src/roles/format.ts`

## Phase 4: User Story 2 - See freshness and refresh (P1)

**Independent test**: fixture brief 34 days old → "Researched 34 days ago", Stale tag, Refresh replaces it.

- [X] T017 [P] [US2] Write failing tests `apps/web/src/roles/research/format.test.ts` (age words: today, 1 day, N days; stale tag over 30) and extend `ResearchPanel.test.tsx` (Refresh button in the summary row; company-renamed line)
- [X] T018 [US2] Implement the summary row in `apps/web/src/roles/research/ResearchPanel.tsx` / `format.ts`; extend `service.test.ts` for same-day replace and older file kept, then make it pass in `apps/server/src/research/service.ts`

## Phase 5: User Story 3 - Company values in grading (P1)

**Independent test**: accept values → role.yaml `values`; grade a behavioral role session → request has the values, report has a Company values dimension and lists values.

- [X] T019 [P] [US3] Write failing tests `apps/server/src/research/suggestions.test.ts`: every transition of data-model.md Suggestion transitions, invalid ones throw not_pending, each returns its timeline event text
- [X] T020 [US3] Implement `apps/server/src/research/suggestions.ts` (data-model.md Suggestion transitions); add `act(slug, kind, action)` to the service (values accept writes `role.yaml` values through roles.applyChange; remove clears them) with failing tests first in `service.test.ts`; route `PUT /roles/:slug/research/suggestions/:kind` with tests in `routes/research.test.ts`
- [X] T021 [P] [US3] Write failing tests `apps/server/src/feedback/companyValues.test.ts`: merge appends the `company-values` dimension only for behavioral/people-management role sessions with values; prompt text lists the values; none → '' (data-model.md CompanyValue, VALUES_TYPES)
- [X] T022 [US3] Implement `apps/server/src/feedback/companyValues.ts`; `company_values` in `prompts/grader/session.md` and `graderPrompts.ts`; `gradingContext` takes optional values; the feedback service reads values via an optional `roles` lookup (wired in `app.ts`) and stores `report.values`; extend `feedback/service.test.ts` (request contains values, report.values, unchanged without role)
- [X] T023 [P] [US3] Write failing web tests for the values card (Add to grading, Dismiss, Undo dismiss, Remove from grading) in `apps/web/src/roles/research/ResearchPanel.test.tsx` and the report line in `apps/web/src/feedback/FeedbackScreen.test.tsx`
- [X] T024 [US3] Implement `apps/web/src/roles/research/SuggestionCards.tsx` (values card) and the "Graded with <Company>'s values" line in `apps/web/src/feedback/ReportPanels.tsx`; timeline sentences for `research` events in `apps/web/src/roles/format.ts`

## Phase 6: User Story 4 - Persona from research (P2)

**Independent test**: accept persona → library persona file with source/role/sources; listed only when practicing for that role.

- [X] T025 [P] [US4] Write failing tests `apps/server/src/research/personaFile.test.ts` (front matter per contracts/files.md, body with the research note, free name `-2` when taken) and extend `service.test.ts` (accept persona writes the file, reloads content, sets `file`)
- [X] T026 [US4] Implement `apps/server/src/research/personaFile.ts` and persona accept in `service.ts`
- [X] T027 [P] [US4] Write failing tests: `apps/server/src/routes/practice.test.ts` or practice service test refuses a persona tied to another role (invalid_setup, field persona); `apps/web/src/practice/rolePrefill.test.ts` selects the role's research persona when the round names none; `apps/web/src/practice/PracticeScreen.test.tsx` lists it only for its role with "(from research)"
- [X] T028 [US4] Implement the refusal in `apps/server/src/practice/service.ts`, the filter and label in `apps/web/src/practice/SetupForm.tsx`, the prefill in `apps/web/src/practice/rolePrefill.ts`, and the persona card in `SuggestionCards.tsx`

## Phase 7: User Story 5 - Reported questions as unverified (P2)

**Independent test**: review → duplicate unchecked → confirm → "Reported: <Company>" with Unverified badges and source link.

- [X] T029 [P] [US5] Write failing tests `apps/server/src/questionBank/questionWriter.test.ts` (createMany writes `extra` keys; edit keeps `verified: false`) and `apps/server/src/research/reported.test.ts` (preview entries from the suggestion; source URL per confirmed row by key/text; collection found by exact name or created; description)
- [X] T030 [US5] Implement `BatchItem.extra` in `apps/server/src/questionBank/questionWriter.ts` and `apps/server/src/research/reported.ts`; service `questionsPreview` and `confirmQuestions` with failing tests first in `service.test.ts`; routes `GET/POST /roles/:slug/research/questions` with tests in `routes/research.test.ts`
- [X] T031 [P] [US5] Write failing web tests: `apps/web/src/questionImport/ImportScreen.test.tsx` (research origin opens the review, confirm posts to the research endpoint, Done offers Back to research); `apps/web/src/questionBank/QuestionBankScreen.test.tsx` and `QuestionDetailScreen.test.tsx` (Unverified tag, source link)
- [X] T032 [US5] Implement the research origin in `apps/web/src/questionImport/ImportScreen.tsx`, the badge in `apps/web/src/questionBank/QuestionList.tsx` and `QuestionDetailScreen.tsx`, the Research source label, and the questions card in `SuggestionCards.tsx`

## Phase 8: User Story 6 - Level and process hints (P3)

**Independent test**: Overview shows "From research" under Level and Interview process with sources and Dismiss.

- [X] T033 [P] [US6] Write failing tests `apps/web/src/roles/research/HintNote.test.tsx` (text, citations, Dismiss calls the action) and extend `apps/web/src/roles/RoleScreen.test.tsx` (Overview shows pending hints, none when dismissed)
- [X] T034 [US6] Implement `apps/web/src/roles/research/HintNote.tsx`, hints on `OverviewPanel.tsx`, and hint cards in `SuggestionCards.tsx`

## Phase 9: Polish & cross-cutting

- [X] T035 Add the research answer and the grader `cases` (company values) to `e2e/fixtures/ai-script.yaml`, the fixture brief `e2e/fixtures/library/roles/northwind-robotics-senior-em-autonomy-platform/research/2026-11-18-brief.md`, and check existing E2E specs still pass with them
- [X] T036 Write the E2E journey `e2e/research.spec.ts` (own role; Research → brief with citations → accept values, persona, review and import questions → collection with Unverified badges → role practice session report shows values; axe check)
- [X] T037 [P] Add `role-research` to `e2e/screenshots/screens.ts`
- [X] T038 [P] Add `scripts/smoke-research.ts` and `"smoke:research"` in `package.json` (real research job, company and title from argv; prints sections, sources, dropped, duration; exit 1 on failure)
- [X] T039 [P] Update `docs/architecture.md` with a "Company research (feature 018)" section (module, request fields, brief file, run lifecycle, values in grading, smoke)
- [X] T040 Run `npm run test:all`; fix until green, no skips, under 300 s

## Dependencies

- Phase 2 blocks all stories. US1 blocks US2–US6 (they act on a brief). US3–US6 are independent
  of each other after US1 (they touch different files except `SuggestionCards.tsx` and
  `service.ts`, so run sequentially there). Polish last.

## Parallel examples

- Phase 2: T003 and T005 and T007 in parallel.
- US1: T008, T009, T010 in parallel; T015 alongside the server tasks.
- US3: T019 and T021 in parallel; T023 with T022.

## Implementation strategy

MVP = Phase 1–3 (a cited brief). Then US2 (freshness), US3 (values, the wireframe's main effect),
then US4, US5, US6, then polish and the full suite.
