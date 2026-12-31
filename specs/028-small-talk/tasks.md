# Tasks: Small talk (028)

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/ in `specs/028-small-talk/`
**Tests**: required (constitution II, TDD): test tasks come first in each phase. E2E is headless Playwright with the fake provider.

## Phase 1: Setup

- [X] T001 Add the small-talk rubric `content/rubrics/small-talk.yaml` (id `small-talk`, categories behavioral/people-management/open-ended, dimensions warmth, engagement, brevity, composure; data-model.md Small-talk rubric) and a `small_talk:` style line to each built-in persona in `content/personas/*.md`
- [X] T002 [P] Add prompt files `prompts/interviewer/small-talk-context.md`, `prompts/interviewer/small-talk-open.md`, `prompts/interviewer/step-small-talk.md`, `prompts/interviewer/step-small-talk-end.md`, `prompts/grader/small-talk-system.md`, `prompts/grader/small-talk.md`, and the `{{small_talk}}` variable in `prompts/interviewer/system.md`

## Phase 2: Foundational (shared schemas)

- [X] T003 Write failing tests in `packages/shared/src/practiceApi.test.ts` and `packages/shared/src/sessionFile.test.ts`: `PracticeSetup.smallTalk`, `TranscriptEntry.kind`/`TranscriptEntry.question` rules (data-model.md TranscriptEntry.kind, TranscriptEntry.question), `isInterviewAnswer`, `allowsSmallTalk`, `## Small talk` render/parse round trip, `## Small talk` refused after a question section, front matter `small_talk`
- [X] T004 Implement them in `packages/shared/src/practiceApi.ts` (data-model.md PracticeSetup.smallTalk, TranscriptEntry.kind, TranscriptEntry.question) and `packages/shared/src/sessionFile.ts`
- [X] T005 Write failing tests in `packages/shared/src/feedback.test.ts` for `SmallTalkGradeSchema` and the report's `smallTalk` / `small_talk` front matter round trip (rated and failed; data-model.md Report smallTalk.rating, Report smallTalk.summary, Report smallTalk.tip), and in `packages/shared/src/content.test.ts` for persona `small_talk`
- [X] T006 Implement them in `packages/shared/src/feedback.ts` (data-model.md Report smallTalk.rating, Report smallTalk.summary, Report smallTalk.tip; SmallTalkGrade dimensions without upper caps), `packages/shared/src/content.ts`, `packages/shared/src/contentApi.ts` (data-model.md Persona.smallTalk) and map it in `apps/server/src/content/parse.ts`

## Phase 3: User Story 1 - Start an interview with small talk (P1)

**Goal**: the live interview opens with up to two small-talk exchanges, then question 1.
**Independent test**: a 1-question behavioral session with small talk: first turn is small talk, question 1 follows after at most two replies.

- [X] T007 [P] [US1] Failing tests in `apps/server/src/practice/steps.test.ts` and `apps/server/src/practice/markers.test.ts`: small-talk steps, `turnKind` for them, `[[SMALL_TALK]]` stripped
- [X] T008 [P] [US1] Failing tests in `apps/server/src/practice/interviewerPrompts.test.ts`: system prompt carries the small-talk block with the persona style (and the description fallback) only when on; small-talk open and step messages
- [X] T009 [US1] Failing tests in `apps/server/src/practice/liveSession.test.ts`: opening is small talk (kind `small-talk`, question 0, `questionNumber` 0); reply 1 then `[[NEXT]]` asks question 1; a reply without a marker continues; reply 2 forces question 1; small-talk replies get no delivery, time to start or audio; question count unchanged; resume after a failure includes the small talk; `small_talk: true` in the file
- [X] T010 [US1] Failing tests in `apps/server/src/practice/check.test.ts` (or the service tests): `smallTalk` refused for system design and coding with field `smallTalk`; the persona style reaches the system prompt; role timeline not written for a session with only small-talk replies
- [X] T011 [US1] Implement steps and marker in `apps/server/src/practice/steps.ts`, `apps/server/src/practice/markers.ts`
- [X] T012 [US1] Implement prompts in `apps/server/src/practice/interviewerPrompts.ts`
- [X] T013 [US1] Implement the warm-up in `apps/server/src/practice/liveSession.ts` (data-model.md Live session warm-up state)
- [X] T014 [US1] Implement setup checks, persona style and `isInterviewAnswer` use in `apps/server/src/practice/service.ts`, and `small_talk` in `apps/server/src/practice/sessionView.ts`; `answered` in `apps/server/src/history/facts.ts`
- [X] T015 [P] [US1] Failing tests in `apps/web/src/practice/setupForm.test.ts` and `apps/web/src/practice/PracticeScreen.test.tsx`: the checkbox (unticked, hint), disabled with the reason for system design/coding, its value sent with Start
- [X] T016 [P] [US1] Failing tests in `apps/web/src/practice/LiveSessionScreen.test.tsx`: header tag "Small talk" during the warm-up, the Small talk card instead of Answer shape, Answer shape back with question 1
- [X] T017 [US1] Implement `SmallTalkChoice` in `apps/web/src/practice/SetupForm.tsx` and `smallTalkFor` in `apps/web/src/practice/setupForm.ts`
- [X] T018 [US1] Implement the header tag in `apps/web/src/practice/SessionHeader.tsx`, `apps/web/src/practice/SmallTalkCard.tsx` and its use in `apps/web/src/practice/LiveSessionScreen.tsx`

## Phase 4: User Story 2 - Rating in the report (P1)

**Goal**: a separate small-talk rating shown in the report.
**Independent test**: grading a session with small talk saves and shows the Small talk section; the main grade's prompt holds no small-talk text.

- [X] T019 [P] [US2] Failing tests in `apps/server/src/feedback/rubricChoice.test.ts`: `small-talk` never chosen
- [X] T020 [P] [US2] Failing tests in `apps/server/src/feedback/smallTalk.test.ts`: context (none without a small-talk reply or rubric), the request text (persona, transcript, rubric), scores kept for known dimensions only, rating mean to one decimal, summary/tip capped, retry once on `invalid_output`, failure becomes `{ failure }`
- [X] T021 [US2] Failing tests in `apps/server/src/feedback/service.test.ts`: a session with small talk gets `smallTalk` in the saved report; the main grader prompt holds no small-talk text; a failed rating still saves the main report; a session without small talk makes no rating call; `apps/server/src/feedback/feedbackFile.test.ts`: body section
- [X] T022 [US2] Implement `apps/server/src/feedback/rubricChoice.ts`, `apps/server/src/feedback/smallTalk.ts`, `apps/server/src/feedback/service.ts`, `apps/server/src/feedback/feedbackFile.ts`
- [X] T023 [P] [US2] Failing tests in `apps/web/src/feedback/FeedbackScreen.test.tsx`: Small talk region with rating, bars, summary, tip; failure text; absent without small talk
- [X] T024 [US2] Implement `apps/web/src/feedback/SmallTalkPanel.tsx` and place it in `apps/web/src/feedback/FeedbackScreen.tsx`

## Phase 5: User Story 3 - Session record (P2)

- [X] T025 [P] [US3] Failing test in `apps/web/src/history/` (session screen test) for the "Small talk" transcript section before Q1
- [X] T026 [US3] Implement in `apps/web/src/history/TranscriptSections.tsx`

## Phase 6: User Story 4 - Full loop (P3)

- [X] T027 [P] [US4] Failing tests in `apps/server/src/loops/service.test.ts` (round 1 gets small talk, round 2 not, refused when round 1 is design/coding; data-model.md Loop) and `apps/web/src/practice/LoopRounds.test.tsx` / `PracticeScreen.test.tsx` (label "Start round 1 with small talk", disabled when the first included round is design/coding, `smallTalk` in the request)
- [X] T028 [US4] Implement (data-model.md Loop) in `packages/shared/src/loops.ts`, `apps/server/src/loops/service.ts`, `apps/web/src/practice/LoopRounds.tsx`, `apps/web/src/practice/SetupForm.tsx`

## Phase 7: Polish & cross-cutting

- [X] T029 E2E journey in `e2e/practice.spec.ts` (headless): tick small talk, small-talk reply, question 1, answer, end, report shows the Small talk section; an axe check of the live screen during small talk and of the report section (FR-020); fake script entries in `e2e/fixtures/ai-script.yaml`
- [X] T030 Graded fixture session with small talk in `e2e/fixtures/library/sessions/` and gate screenshots `live-small-talk` and `small-talk-report` in `e2e/screenshots/screens.ts`
- [X] T031 Architecture paragraph "Small talk (feature 028)" in `docs/architecture.md`
- [ ] T032 `npm run test:all` green, zero skipped, under 300 s

## Dependencies

- Phase 1-2 before all stories. US1 before US2 (rating needs small-talk transcripts), US3 and US4 after US1. Polish last.
- Parallel: T001/T002; T007/T008; T015/T016 with server tasks; T019/T020/T023.

## Implementation strategy

MVP = US1 + US2 (the request: small talk and its rating). US3 and US4 are small follow-ons.
