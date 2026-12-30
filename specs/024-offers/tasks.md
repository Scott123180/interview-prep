# Tasks: Offers and negotiation

**Input**: Design documents from `specs/024-offers/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

TDD (constitution II): in every phase the test tasks come first and must fail before the code
that makes them pass. E2E is one headless Playwright spec.

## Phase 1: Setup

- [X] T001 Confirm the branch `024-offers` and a green baseline of the areas touched: `npx vitest run apps/server/src/coach apps/server/src/inbox apps/web/src/coach apps/web/src/inbox packages/shared/src/coach.test.ts packages/shared/src/inbox.test.ts`

## Phase 2: Foundational (blocking)

- [X] T002 [P] Write schema tests in packages/shared/src/offers.test.ts for `OfferFileSchema` (data-model.md OfferFile.role, OfferFile.level_name, OfferFile.level, OfferFile.currency, OfferFile.base, OfferFile.bonus_percent, OfferFile.equity, OfferFile.sign_on, OfferFile.team, OfferFile.team_match, OfferFile.work, OfferFile.decide_by, OfferFile.status, OfferFile.notes, OfferFile.source, OfferFile.source_ref, OfferFile.created, OfferFile.updated; Equity.value, Equity.shares, Equity.percent, Equity.strike, Equity.years, Equity.cliff_months and the cliff ≤ vesting refinement; options need shares or percent), `PrioritiesFileSchema` (data-model.md PrioritiesFile.priorities, PrioritiesFile.updated) and `OfferInputSchema` (data-model.md OfferInput: blank strings are "not given", every bad field named)
- [X] T003 [P] Write tests in packages/shared/src/offers.test.ts for `yearOne` (wireframe figures 471,750 and 253,000 + options; no base → null; cliff over 12 months → rsu 'cliff'; no equity; rounding half up; research R2), `equityText` ("600,000 RSU · 1-yr cliff", "0.08% options · strike 4.10", shares), `levelBelow` (confirmed level above on the same track only; research R4), `offerSlug` (role slug; `priorities` → `priorities--offer`) and `negotiationSteps` (research R3: order by deadline then company, more-time only when a later or undated offer exists and the deadline has not passed, counter-level vs counter-package, team-match, wording)
- [X] T004 Implement packages/shared/src/offers.ts: `PRIORITIES` and labels (data-model.md PrioritiesFile.priorities), `OfferFileSchema`, `EquityFileSchema`, `PrioritiesFileSchema`, `OfferInputSchema` (data-model.md OfferInput.levelName, OfferInput.level, OfferInput.currency, OfferInput.base, OfferInput.bonusPercent, OfferInput.equity, OfferInput.signOn, OfferInput.team, OfferInput.teamMatch, OfferInput.work, OfferInput.decideBy, OfferInput.status, OfferInput.notes), `OfferSchema` (data-model.md Offer.slug, Offer.file), `offerFromFile`/`offerToFile`, `yearOne`, `equityText`, `levelBelow`, `offerSlug`, `negotiationSteps` (data-model.md NegotiationStep.role, NegotiationStep.kind, NegotiationStep.text, NegotiationStep.action), `OfferViewSchema` (data-model.md OfferView.offer, OfferView.role, OfferView.levelName, OfferView.warnings, OfferView.head, OfferView.askedFor, OfferView.yearOne, OfferView.daysLeft), `OffersViewSchema` (data-model.md OffersView.library, OffersView.today, OffersView.open, OffersView.decided, OffersView.missing, OffersView.roles, OffersView.issues, OffersView.priorities, OffersView.steps, OffersView.mixedCurrencies, OffersView.coach, OffersView.extraction), `OfferFormSchema` (GET /offers/:role answer); export from packages/shared/src/index.ts
- [X] T005 [P] Write offer file tests in apps/server/src/offers/file.test.ts: render then read round trip with the header comment and snake_case keys, absent optional fields left out, invalid YAML and a bad field named `offers/<slug>.yaml` + field, `priorities.yaml` skipped when listing offers, list of a missing folder is empty
- [X] T006 Implement apps/server/src/offers/file.ts (read/render offer and priorities files, list the folder, atomic writes through `writeFileAtomic`, `removeFile`) and apps/server/src/offers/index.ts

**Checkpoint**: offers and priorities read and write as files; the arithmetic and steps are tested.

## Phase 3: User Story 1 - Enter an offer and compare side by side (P1) MVP

**Goal**: add, edit and delete an offer for a role; Offers shows the comparison table.
**Independent test**: two offers through the form → table rows and totals match; files written.

- [X] T007 [P] [US1] Write offer service tests with a temp library in apps/server/src/offers/service.test.ts: `save` creates (created/updated set, source typed) and replaces (created kept) the file for a role; unknown role 404; `get` answers a prefill from the role (level name, confirmed level) when there is no offer; `remove`; `view` orders open offers by decide-by then company, computes head, levelName, askedFor (data-model.md OfferView.askedFor), yearOne and daysLeft, lists active roles at stage offer without an offer under `missing`, active roles without an offer under `roles`, unreadable files and offers of unknown roles under `issues`, offers of archived roles under `decided`, `mixedCurrencies`, a level not on the role's track as a warning; no library → `library: false`
- [X] T008 [P] [US1] Write route tests in apps/server/src/routes/offers.test.ts: GET /api/offers, GET /api/offers/:role (200, 404), PUT /api/offers/:role (201 then 200; 422 names every bad field and writes nothing), DELETE (200, 404)
- [X] T009 [US1] Implement apps/server/src/offers/service.ts `createOfferService({ content, roles, ai, now })` with `view`, `get`, `save`, `remove` through one `serialized` queue and `writableLibrary`
- [X] T010 [US1] Implement apps/server/src/routes/offers.ts and wire `createOfferService` after roles in apps/server/src/app.ts
- [X] T011 [P] [US1] Write web tests in apps/web/src/offers/format.test.ts (money with separators and currency code rules, year-one text, decide-by text "6 days left"/"today"/"passed") and apps/web/src/offers/offerForm.test.ts (values ↔ OfferInput for none/RSU/options, blank fields, field errors from the shared schema)
- [X] T012 [P] [US1] Write component tests in apps/web/src/offers/OffersScreen.test.tsx (table with column and row headers, the wireframe values, asked-for warning, missing offers with Add the offer links, add-an-offer picker, empty state, no library notice, problems list, privacy line naming the provider, mixed-currency note) and apps/web/src/offers/OfferFormScreen.test.tsx (prefill from the role, equity kind switches fields, Save posts and returns to /offers, server field errors shown, Delete asks and removes)
- [X] T013 [US1] Implement apps/web/src/offers/{api.ts,format.ts,offerForm.ts,OfferTable.tsx,OffersScreen.tsx,OfferFormScreen.tsx,index.ts}, the routes `/offers` and `/offers/:role/edit` in apps/web/src/App.tsx, and styles in apps/web/src/styles (table scrolls inside its card at 360 px)
- [X] T014 [US1] Add the "Compare offers" link to the Roles board header in apps/web/src/roles/RolesScreen.tsx with a test in apps/web/src/roles/RolesScreen.test.tsx

**Checkpoint**: offers can be typed in and compared.

## Phase 4: User Story 2 - Priorities and negotiation steps (P1)

**Goal**: priorities persist; the steps card lists deadline-ordered steps with actions.
**Independent test**: toggle priorities and reload; check steps for the two sample offers.

- [X] T015 [P] [US2] Write service and route tests: `setPriorities` stores in list order without duplicates (data-model.md PrioritiesFile.priorities) and `view` returns them and `steps`; PUT /api/priorities (200; 422 unknown priority) in apps/server/src/offers/service.test.ts and apps/server/src/routes/offers.test.ts
- [X] T016 [P] [US2] Write component tests in apps/web/src/offers/OffersScreen.test.tsx: chips with aria-pressed save on press and revert with an alert on failure; steps listed with "Draft email: Ferrous Pay" style links to `/coach?mode=offers&offer=<role>&from=<draft|roleplay|team>`; no steps text; Practice the negotiation link
- [X] T017 [US2] Implement `setPriorities` in apps/server/src/offers/service.ts and PUT /api/priorities in apps/server/src/routes/offers.ts
- [X] T018 [US2] Implement apps/web/src/offers/PrioritiesCard.tsx and apps/web/src/offers/NegotiationCard.tsx and place them in OffersScreen.tsx

## Phase 5: User Story 3 - Coach in the Offers and negotiation mode (P1)

**Goal**: the steps open the coach in the new mode with the offer as subject and offers context.
**Independent test**: Role-play the call → coach mode, subject line, starter, Offers ticked; send → reply saved.

- [X] T019 [P] [US3] Write shared coach tests in packages/shared/src/coach.test.ts: mode `offers` and its label, `sources.offers` defaults to false when absent, `defaultSources('offers')` turns on only offers, the others leave it off, subject kind `offer`, front matter `offer` (data-model.md Coach additions)
- [X] T020 [P] [US3] Write context tests in apps/server/src/coach/context.test.ts: the offers section lists open offers with terms, year-one estimate, levels and days left, decided offers one line each, priorities or "No priorities given.", "There are no offers." when empty, cut at `BUDGETS.offers`; the offer subject section; a missing offer subject says it was deleted; offers off sends no offer numbers (SC-004)
- [X] T021 [P] [US3] Write coach service tests in apps/server/src/coach/service.test.ts: start in mode offers with no subject and with an offer subject (front matter `offer`), 422 for another subject kind, 404 for an unknown offer; view subject label "Offer: Ferrous Pay · EM II" and `missing`; home lists open offers; the reply runs on prompt id `coach/offers`
- [X] T022 [US3] Implement the shared coach changes in packages/shared/src/coach.ts (data-model.md Coach additions: CoachSources.offers, CoachSubject.kind, CoachFrontMatter.offer, SubjectView.kind, CoachHome.offers; plus COACH_MODES, labels, defaultSources, CONTEXT_PARTS)
- [X] T023 [US3] Implement the offers source and subject in apps/server/src/coach/sources.ts and apps/server/src/coach/context.ts (BUDGETS.offers = 4000), subject check, view and home in apps/server/src/coach/service.ts, and pass the offer service into the coach in apps/server/src/app.ts
- [X] T024 [US3] Write prompts/coach/offers.md (FR-014: weigh against priorities, no invented market figures, ready-to-send drafts, role-play as the subject company's recruiter until "feedback", then step out and give feedback) and add a `coach/offers` reply to e2e/fixtures/ai-script.yaml
- [X] T025 [P] [US3] Write web tests in apps/web/src/coach/CoachScreen.test.tsx and apps/web/src/coach/format.test.ts (create if missing): the mode chip, subject line from `?offer=` via home.offers, deleted offer disables sending, starters for draft/roleplay/team/none naming the company, the "Offers and priorities" checkbox and its privacy line
- [X] T026 [US3] Implement the web coach changes in apps/web/src/coach/CoachScreen.tsx, apps/web/src/coach/ContextPanel.tsx and apps/web/src/coach/format.ts

## Phase 6: User Story 4 - Offer terms from the inbox (P2)

**Goal**: an offer letter's terms become a suggestion; apply writes the offer; Undo restores it.
**Independent test**: scripted extraction → apply → file; undo → file as before.

- [X] T027 [P] [US4] Write shared inbox tests in packages/shared/src/inbox.test.ts for the `offer` kind (data-model.md Inbox offer suggestion: nullable fields, numbers from strings with commas, at least one field, stored suggestion round trip snake_case)
- [X] T028 [P] [US4] Write offer service tests in apps/server/src/offers/service.test.ts for `applyTerms` (creates with status open, source inbox and source_ref; changes only the given fields; equity kind rules of data-model.md Terms patch; returns `before`) and `restore` (puts back `before`, removes a created file, refuses with 409 `changed_since` when `updated` differs)
- [X] T029 [P] [US4] Write inbox service tests in apps/server/src/inbox/service.test.ts: applying an offer suggestion writes the offer and a change line (data-model.md Inbox change line); no role → 409 `no_role`; edit body checked with the kind's fields; Undo restores the offer and makes the suggestion pending; Undo after an offer edit → 409 `changed_since`; the bytes of a restored file equal the earlier file (SC-005)
- [X] T030 [US4] Implement the `offer` kind in packages/shared/src/inbox.ts (KIND_FIELDS, AiSuggestionSchema, SuggestionSchema) with data-model.md Inbox offer suggestion fields OfferSuggestion.levelName, OfferSuggestion.currency, OfferSuggestion.base, OfferSuggestion.bonusPercent, OfferSuggestion.equityKind, OfferSuggestion.equityValue, OfferSuggestion.equityShares, OfferSuggestion.equityPercent, OfferSuggestion.strike, OfferSuggestion.vestingYears, OfferSuggestion.cliffMonths, OfferSuggestion.signOn, OfferSuggestion.teamName, OfferSuggestion.teamSize, OfferSuggestion.decideBy, OfferSuggestion.quote
- [X] T031 [US4] Implement `applyTerms` and `restore` in apps/server/src/offers/service.ts; apply and undo of the offer kind in apps/server/src/inbox/service.ts (options.offers; data-model.md Inbox change line ChangeLine.type, ChangeLine.role, ChangeLine.summary, ChangeLine.before, ChangeLine.after), wiring in apps/server/src/app.ts
- [X] T032 [US4] Add the offer kind to prompts/extraction/inbox-system.md
- [X] T033 [P] [US4] Write web tests in apps/web/src/inbox/format.test.ts and apps/web/src/inbox/editForm.test.ts (sentence, edit fields and body for the offer kind) and implement them in apps/web/src/inbox/format.ts, apps/web/src/inbox/editForm.ts and apps/web/src/inbox/SuggestionRow.tsx ("Open in Offers")

## Phase 7: User Story 5 - Decided offers (P3)

- [X] T034 [P] [US5] Write tests: `setStatus` (service) and PUT /api/offers/:role/status (route: 200, 404, 422) in apps/server/src/offers/service.test.ts and apps/server/src/routes/offers.test.ts; Decided list with Reopen in apps/web/src/offers/OffersScreen.test.tsx
- [X] T035 [US5] Implement `setStatus`, the status route and the Decided region with Reopen in apps/server/src/offers/service.ts, apps/server/src/routes/offers.ts and apps/web/src/offers/OffersScreen.tsx

## Phase 8: Polish & cross-cutting

- [X] T036 Write the E2E journey e2e/offers.spec.ts (headless): Roles › Compare offers → add two offers through the form → table values and totals → toggle a priority and reload → Role-play the call → coach mode with subject and starter → Send → fake reply; axe check and 360 px without page overflow
- [X] T037 Add gate screenshot entries (Offers with two offers, the offer form, the coach in offers mode) in e2e/screenshots/screens.ts
- [X] T038 Update docs/architecture.md (an "Offers (feature 024)" section, `offers/` in the library folders) and run `npm run test:all` (green, zero skipped, under 300 s)

## Dependencies

- Phase 2 blocks everything. US1 (Phase 3) blocks US2, US3 and US5 (they extend its service and
  screen). US4 needs Phase 2 and US1's service (`applyTerms` lives there). US3 needs US1's service.
- Polish after all stories.

## Parallel examples

- Phase 2: T002, T003 and T005 together.
- US1: T007, T008, T011 and T012 together, then T009 → T010 and T013.
- US3: T019, T020, T021 and T025 together.
- US4: T027, T028 and T029 together.

## Implementation strategy

MVP is US1 (typed offers compared). Then US2 and US3 make the negotiation coach (the row's core),
US4 adds the inbox path, US5 the decided list, and Polish the journey, screenshots and docs.

## Phase 9: Convergence

- [X] T039 Treat offer-terms suggestions as needing the item's role in the inbox UI (disabled Apply with "Create the role or pick one first.", not the primary suggestion) via a shared `needsItemRole(kind)` in packages/shared/src/inbox.ts used by apps/web/src/inbox/SuggestionRow.tsx and apps/web/src/inbox/ItemCard.tsx, with tests per FR-017 (partial)
- [X] T040 Add an axe check and a 360 px overflow check on the offer form in e2e/offers.spec.ts per FR-021 (partial)
