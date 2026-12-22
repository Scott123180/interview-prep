# Implementation Plan: Coach chat

**Branch**: `015-coach-chat` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A new server module `apps/server/src/coach/` runs coach conversations: one long-lived
`forJob('coach').openConversation` per open conversation, prompts from `prompts/coach/`
(`system.md` shared, `ask.md`, `check-in.md`, `debrief.md`, `prep.md` per mode, `resume.md` for a
replay, `context.md` for the context block). Each message builds the context from files through
the other modules' public interfaces (plan view and catch-up, roles, history facts and attempts,
feedback view, inbox view), bounded per source (research R2), and sends it only when it changed
since the conversation last received it (D-223). Replies stream as NDJSON; a marker filter holds
back the `<plan-change>` block (R3), which is parsed and checked with a zod schema when the reply
ends. The plan module gains `coach.ts` (pure: changes → a `Proposal`, with 012's rules enforced on
the touched weeks) and two service methods, `proposalPreview` and `applyProposal`, that reuse
014's `diffOf`, basis check and Apply path, writing one `coach` change line that holds the whole
previous plan, so 012's Undo reverts it. Conversations are Markdown files `coach/<id>.md` (front
matter + transcript, R5) written atomically through one queue. The web app gets the Coach screen
(`/coach`, `/coach/:id`) with mode chips, chat log, proposal cards using 014's `PlanDiff`, the
context panel with the plain summary and the exact text, the conversation list, Stop and Try
again; and the entry links on the feedback report, Today (Ask the coach, weekly check-in nudge),
the catch-up screen and question detail.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing only (Hono, zod 4, yaml 2, gray-matter via `parseFrontMatter`,
React 19, react-router)

**Storage**: new library folder `coach/` (one Markdown file per conversation); plan changes through
012's `plan.yaml` and `changes.jsonl` (new source `coach`; `extra_minutes` may be negative).

**Testing**: Vitest. Shared: conversation file schema, change schema, API schemas. Server (pure):
block parser and stream filter, change validation and enforcement, context sections and budgets,
summary, file render/parse (escaping, issues), slug/id. Server (fake provider): turns per mode,
proposal block, malformed block, mid-stream failure, stop, retry, resume replay, apply / stale /
dismiss / undo; routes in-process. Fake provider: partial-then-fail and message cases. Web:
CoachScreen (send, stream, stop, failure, proposal Apply/Dismiss, toggles and summary, list and
delete), entry links. E2E: `e2e/coach.spec.ts` (ask journey) and a debrief journey appended to the
serial `e2e/plan.spec.ts` (it owns plan writes, D-184/D-199). Screenshots: a fixture conversation
with a pending proposal.

**Target Platform**: local web app, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: context built in well under 100 ms for a library of hundreds of sessions;
first text forwarded as soon as the provider yields it; Stop ends the turn within a second.

**Constraints**: context ≤ 24,000 characters per message; nothing changes in the plan before
Apply; functions ≤ 30 lines except Complexity Tracking; 360 px; no new dependency.

**Scale/Scope**: ~11 routes, 1 new screen, 4 changed screens, 6 prompts, ~12 new server files.

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-220–D-224), plan decisions (D-225–D-233) logged | Pass |
| II. TDD, fast | pure parts unit-tested; fake provider scripts; one new E2E file plus one serial test | Pass |
| III. Headless E2E | existing headless configs | Pass |
| IV. Files are truth | conversations are Markdown with a validated front matter; prompts are files; nothing cached besides in-memory live conversations | Pass |
| V. AI behind interfaces | `forJob('coach')` only; failures typed; no fallback; the summary says what leaves and which provider/model/effort | Pass |
| VI. Suggestions | proposals are previews until Apply; Apply writes one change line with Undo | Pass |
| VII. Simple UI | Send is the one primary action (Apply on a card is the card's own); log/live region; 360 px | Pass |
| VIII. Small, modular | coach module uses only public interfaces (`plan/index.ts`, `roles`, `history`, `feedback`, `inbox`, `ai`); plan logic stays in the plan module | Pass |
| IX. Review | analyze, code-review, converge | Pass |

Post-design re-check: Pass.

## Project Structure

### Documentation (this feature)

```text
specs/015-coach-chat/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/files.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── coach.ts           new: modes, sources, CoachChange/CoachProposalBlock, conversation file
│                      schema, API schemas (views, events, context summary, requests)
├── plan.ts            PLAN_SOURCES + coach; extra_minutes may be negative; week time ≥ 0 check
├── replan.ts          PlanDiffView (preview without option/input) for PlanDiff
├── picks.ts           TodayView.coach { checkInDue }
└── index.ts           re-export
prompts/coach/         system.md ask.md check-in.md debrief.md prep.md resume.md context.md
apps/server/src/ai/fake/provider.ts   partial-then-fail and `cases` conversation scripts
apps/server/src/plan/
├── coach.ts           new (pure): checkChanges, applyChanges, enforceTouched → Proposal
├── enforce.ts         trimIncoming (rules applied to incoming items only)
├── replan.ts          shared writeProposal; proposalPreview, applyProposal
├── files.ts / service.ts  append returns the id; undo keeps done marks for coach lines
└── index.ts           + CoachPlanPreview types
apps/server/src/coach/
├── block.ts           marker stream filter + block parse/validate (pure)
├── context.ts         sections per source with budgets; summary; exact text (pure)
├── sources.ts         reads the data for the sections from the other modules
├── conversationFile.ts render/parse coach/<id>.md (pure)
├── store.ts           list/read/write/delete files; ids; queue
├── live.ts            one conversation's turns: send, stream, stop, retry, replay
├── proposals.ts       proposal views (preview / state) and apply / dismiss / undo
├── service.ts         createCoachService: composes the above; lastCheckIn()
└── index.ts           public interface
apps/server/src/routes/coach.ts       routes
apps/server/src/today/                checkInDue
apps/server/src/app.ts                wiring
apps/web/src/coach/
├── CoachScreen.tsx    layout, mode chips, subject
├── ChatLog.tsx        messages, streaming reply, proposal cards
├── ProposalCard.tsx   PlanDiff + Apply/Dismiss/Undo
├── ContextPanel.tsx   toggles, summary, exact text, provider line
├── ConversationList.tsx list, open, delete
├── Composer.tsx       input, Send, Stop
├── useCoachChat.ts    state + NDJSON streaming
├── api.ts  format.ts  index.ts
apps/web/src/plan/PlanDiff.tsx        accepts PlanDiffView
apps/web/src/feedback/ReportPanels.tsx, FeedbackScreen.tsx   Debrief with coach
apps/web/src/today/TodayScreen.tsx    Ask the coach, check-in nudge
apps/web/src/plan/CatchUpScreen.tsx   Talk it through
apps/web/src/questionBank/QuestionDetailScreen.tsx  Prep with coach
apps/web/src/shell/destinations.ts, App.tsx  Coach built
e2e/coach.spec.ts  e2e/plan.spec.ts  e2e/fixtures/ai-script.yaml
e2e/fixtures/plan-library/coach/…     screenshot fixture conversation
e2e/screenshots/screens.ts            coach shot
docs/architecture.md                  coach paragraph
```

**Structure Decision**: the coach is its own module because it owns its files (`coach/`) and its
conversations; it reads everything else through public interfaces. Turning coach changes into a
plan proposal, enforcing the rules and writing the plan stay in the plan module next to 014's
options, so there is one plan writer and one Apply path.

## Plan decisions (logged in docs/decisions.md)

- D-225: context budgets per source (research R2).
- D-226: stream filter, block grammar, limits and the malformed path (R3).
- D-227: change checks and rule enforcement for coach proposals (R4).
- D-228: one Apply path: `writeProposal` shared with re-plan; `coach` line summary/details; undo
  keeps done marks; `applyProposal` returns the change id; previews recomputed on read (R4).
- D-229: conversation file format, id and slug, escaping, proposals in front matter (R5).
- D-230: turns: the user message saved first; replies run to the end if the page goes away; Stop
  keeps partial text marked stopped; a failure discards partial text; Try again resends; replay
  prompt bounded to the last 30,000 characters (R6).
- D-231: fake provider conversation scripts gain partial-then-fail items and `cases` by message
  text (R7).
- D-232: Today's weekly check-in nudge rule and `TodayView.coach` (R8).
- D-233: routes and screens (`/coach`, `/coach/:id`, entry query parameters) and the E2E layout
  (R9).

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createCoachService` and `createLiveConversation` factory closures exceed 30 lines | each holds small functions (≤ 30 lines) sharing one in-memory state (live conversations, queue) | module-level functions would thread the state through every call |
| `createReplan` grows by two methods | coach proposals must share its queue, basis and Apply path | a second writer would race on plan.yaml and duplicate the stale check |
| `CoachScreen` keeps several pieces of state | mode, subject, sources, conversation and stream state are one screen's state | a global store is a new pattern for one screen |
