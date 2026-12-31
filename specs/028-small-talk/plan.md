# Implementation Plan: Small talk

**Branch**: `028-small-talk` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

An optional warm-up before question 1 of a conversation interview (behavioral, people management, open-ended). The setup gets a `smallTalk` flag; 006's live session runs up to two app-driven small-talk exchanges (new steps and a `[[SMALL_TALK]]` marker, D-075 style) before the opening question, in the same interviewer conversation, with the persona's optional `small_talk` style in the system prompt. Small-talk lines are ordinary transcript entries with `question: 0` (interviewer kind `small-talk`, candidate kind `answer`), saved as a `## Small talk` section of `session.md`, so the live screen, voice, read-aloud and History show them with no new plumbing; the server records no delivery, time to start or audio for them. Grading runs a second, independent grader request (`grader/small-talk`) against `content/rubrics/small-talk.yaml` alongside the main grade, and the report gains an optional `smallTalk` block (rating or failure). Loops pass the flag to round 1.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19, Node 22

**Primary Dependencies**: existing only (Hono, zod, React Router, the AI runtime, the prompt loader)

**Storage**: `session.md` (new optional `small_talk: true` front matter key and a `## Small talk` transcript section), `feedback.md` (new optional `small_talk` block), `loops/<id>.yaml` (optional `small_talk`), persona files (optional `small_talk` line), new `content/rubrics/small-talk.yaml`, new prompt files

**Testing**: Vitest (shared, server with the fake provider, web with Testing Library), one headless Playwright journey

**Target Platform**: local web app

**Project Type**: web application (`apps/web`, `apps/server`, `packages/shared`)

**Performance Goals**: the rating adds no wall-clock time (parallel with the main grade)

**Constraints**: the main grade must not see small talk (SC-002); old session and report files read unchanged; 360 px

**Scale/Scope**: setup form, live behavioral layout, feedback report, history transcript, loops; practice and feedback server modules

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Spec-first | Spec, clarifications (D-463 to D-468) and this plan precede code |
| II. TDD | Tests first per task; `npm run test:changed`; full suite before done |
| III. Headless E2E | One journey in `e2e/practice.spec.ts` (small talk on → rating in report); fake provider |
| IV. Files are truth | Small talk lives in `session.md` as readable Markdown; the rating in `feedback.md`; the rubric and the persona style are content files; prompts are files |
| V. AI behind interfaces | Interviewer turns through the existing `interviewer` conversation; the rating through `forJob('grader').complete` with a zod schema; no new job, no fallback |
| VI. Suggestions | The rating is labelled AI-inferred with its rubric and model, like the report |
| VII. Accessible UI | Checkbox with hint, header tag text, a labelled region for the report section; 360 px |
| VIII. Modular code | Changes stay inside `practice/`, `feedback/`, `loops/`, `content/`; feedback reads sessions through the practice public view only |
| IX. Review | analyze, code review, converge |

Result: PASS. Re-check after design: PASS.

## Design

### Shared (`packages/shared`)

- `practiceApi.ts`: `PracticeSetupSchema.smallTalk?: boolean`; `ENTRY_KINDS` gains `small-talk`; `TranscriptEntrySchema.question` min 0 with refines: `small-talk` ⇔ interviewer at question 0; question 0 ⇒ kind `small-talk` or `answer`. `SMALL_TALK_MAX_REPLIES = 2`, `SMALL_TALK_TYPES` (`behavioral`, `people-management`, `open-ended`), `allowsSmallTalk(type)`, `isInterviewAnswer(entry)` (an answer with question ≥ 1).
- `sessionFile.ts`: front matter `small_talk: z.boolean().optional()`; `renderTranscript` writes question 0 as `## Small talk` (first section only); `parseTranscript` reads it (`**Interviewer:**` → `small-talk`, `**You:**` → `answer`).
- `feedback.ts`: `SmallTalkGradeSchema` (AI output: `dimensions[{id, score, comment}]`, `summary`, `tip`; minimums only, D-442 style); `ReportSmallTalkSchema` = `{ rubric, dimensions[{id,name,score,comment}], rating, summary, tip }` or `{ failure: string }`; report field `smallTalk` (API) / `small_talk` (file); `SMALL_TALK_RUBRIC = 'small-talk'`.
- `content.ts` / `contentApi.ts`: persona front matter `small_talk` (text, optional) → `Persona.smallTalk`.
- `loops.ts`: `LoopRequest.smallTalk?`, `LoopFile.small_talk?`.

### Server

- `practice/steps.ts`: `Step` adds `small-talk-open`, `small-talk`, `small-talk-end`; `Marker` adds `SMALL_TALK`; `InterviewerTurnKind` adds `small-talk`; `smallTalkStep(replies)`; `turnKind` maps `small-talk-open` → `small-talk`, `small-talk` + `NEXT` → `question` else `small-talk`, `small-talk-end` → `question`.
- `practice/markers.ts`: accepts `[[SMALL_TALK]]`.
- `practice/interviewerPrompts.ts`: `system()` gets `small_talk` (rendered `interviewer/small-talk-context` with the persona style, empty when off); `smallTalkOpen()`; `afterSmallTalk(answer, { step, question })` renders `interviewer/answer` with `interviewer/step-small-talk` or `-end`.
- `practice/liveSession.ts`: a small warm-up state (`warming`, `replies`); opening uses the small-talk open while warming; `prepare` routes a warming answer to `smallTalkMessage` (entry at question 0, recording dropped, no delivery, no start); `applyTurn` handles kind `small-talk` (question 0, `asked` unchanged); `frontMatter` writes `small_talk: true`. Rounds are never warmed (setup refused earlier).
- `practice/service.ts`: `resolveSetup` refuses `smallTalk` for types outside `SMALL_TALK_TYPES` (field `smallTalk`); passes the persona style to the system prompt; `recordPractice`/`recordRehearsal` use `isInterviewAnswer`.
- `practice/sessionView.ts`: `setupOf` maps `small_talk`.
- `history/facts.ts`: `answered` uses `isInterviewAnswer`.
- `feedback/rubricChoice.ts`: excludes `small-talk` from the main rubric choice.
- `feedback/smallTalk.ts` (new): `smallTalkContext(view, rubrics)` (the question-0 entries and the rubric; undefined when there is no small-talk reply or no rubric), `rateSmallTalk(...)` (one `grader/small-talk` request, one retry on `invalid_output`, scores clamped to known dimensions, summary capped 600, tip 300, rating = mean to one decimal), failures become `{ failure }`.
- `feedback/service.ts`: `produce` runs the main grade and the rating with `Promise.all`; the rating never rejects.
- `feedback/feedbackFile.ts`: readable body gains a "Small talk" section when present.
- `loops/service.ts`: `small_talk` saved from the request; `setupFor` adds `smallTalk: true` to round 1 only.
- Content: `content/rubrics/small-talk.yaml` (categories: the three conversation types; dimensions warmth, engagement, brevity, composure); persona files get `small_talk:` lines.
- Prompts: `interviewer/small-talk-context.md`, `interviewer/small-talk-open.md`, `interviewer/step-small-talk.md`, `interviewer/step-small-talk-end.md`, `grader/small-talk-system.md`, `grader/small-talk.md`; `interviewer/system.md` gains `{{small_talk}}`.

### Web

- `practice/SetupForm.tsx`: `SmallTalkChoice` checkbox after Interviewer voice; label "Start with small talk" / "Start round 1 with small talk"; disabled with the reason for design/coding or a loop whose first included round is one; the value is kept only when allowed (`smallTalkFor(setup, firstRoundType)` in `setupForm.ts`).
- `practice/LoopRounds.tsx`: `loopRequest` passes `smallTalk`.
- `practice/SessionHeader.tsx`: tag "Small talk" while `questionNumber === 0` and a small-talk turn exists.
- `practice/LiveSessionScreen.tsx`: while warming, the side panel shows `SmallTalkCard` instead of `AnswerShapePanel`; `Conversation` labels unchanged ("Interviewer").
- `history/TranscriptSections.tsx`: section title "Small talk" for question 0; `WHO` gains `small-talk`.
- `feedback/SmallTalkPanel.tsx` (new): region "Small talk": rating `x.x/5`, bars per dimension with comments, summary, tip, AI-inferred line; or the failure text. Placed after the signal/rubric grid.

### Complexity Tracking

| Item | Why | Simpler alternative rejected |
|------|-----|------------------------------|
| Small-talk entries share the transcript (question 0) rather than a separate list | The live screen, voice panel resets, read-aloud, start clock and History all key off the transcript; a separate list would need parallel plumbing in each | Separate `smallTalk` array: touches more code and risks the voice/turn keys not advancing during the warm-up |
| A second grader request per graded session with small talk | Guarantees the main grade never sees the small talk (SC-002); runs in parallel so no extra wait | One combined request: cheaper, but the main scores could be swayed and a schema problem in the extra block would fail the whole grade |

No deviation from `docs/architecture.md`; the architecture gets a "Small talk (feature 028)" paragraph.

## Project Structure

```text
specs/028-small-talk/
├── plan.md  research.md  data-model.md  quickstart.md  contracts/ (files.md, api.md, ui.md)  tasks.md

packages/shared/src/   practiceApi.ts sessionFile.ts feedback.ts content.ts contentApi.ts loops.ts
apps/server/src/       practice/ (steps, markers, interviewerPrompts, liveSession, service, sessionView)
                       feedback/ (smallTalk.ts new, service, rubricChoice, feedbackFile)
                       loops/service.ts  history/facts.ts  content/parse.ts
apps/web/src/          practice/ (SetupForm, setupForm, LoopRounds, SessionHeader, LiveSessionScreen, SmallTalkCard new)
                       feedback/ (SmallTalkPanel new, FeedbackScreen)  history/TranscriptSections.tsx
content/rubrics/small-talk.yaml  content/personas/*.md  prompts/interviewer/*  prompts/grader/*
e2e/practice.spec.ts  e2e/fixtures/ai-script.yaml  e2e/screenshots/screens.ts  e2e/fixtures/library (graded fixture with small talk)
```
