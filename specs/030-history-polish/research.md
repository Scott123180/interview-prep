# Research: History polish

## R1. Where coach conversations are read

- **Decision**: a stat-checked chat index inside `history/` (`chatIndex.ts`), parsing with `readConversationText` exported from `coach/index.ts`.
- **Rationale**: History must fold each conversation's text for search; caching per file version (mtime, ctime, size) keeps a search over hundreds of chats from re-reading and re-folding unchanged files (008 R1, D-109). The parser stays owned by the coach module (constitution VIII).
- **Alternatives**: calling the coach service's list (re-reads every file per request, no fold cache); duplicating the parser in history (two owners of one format).

## R2. Where plan weeks and plan tags come from

- **Decision**: an injected `plan()` returning the plan service's view body (`PlanBody`), wired late in `app.ts`; History derives the span from `start` and `weeks.length` and the tags from items with `doneBy: 'session'`.
- **Rationale**: the plan view already reconciles, rolls forward and derives which session marked which item (012 R7); reusing it means History and the Plan screen always agree. Trends (022) already reads `plans.view()` per request.
- **Alternatives**: reading `plan.yaml` directly and re-running `progressOf` (duplicates 012 logic and its reconcile/roll order).

## R3. Week grouping with a plan

- **Decision**: a record with a plan week is grouped by that plan week (start = plan start + 7 × (N − 1), local), labelled with the calendar label of that start plus " · plan week N"; other records keep 008's Monday calendar weeks.
- **Rationale**: plans start on a Monday (012), so plan weeks and calendar weeks coincide and the labels stay familiar ("This week · plan week 1" as in the wireframe); a hand-edited non-Monday start still groups correctly inside the plan.

## R4. One list or two in the API

- **Decision**: keep `sessions` unchanged and add `chats`; the browser merges them.
- **Rationale**: the Roles screen and its tests read `sessions` from the same endpoint; adding a list leaves them untouched (FR-016), and a session entry keeps its exact shape plus two defaulted fields.

## R5. Filter semantics

- **Decision**: `type=coach-chats` lists chats only (session filters ignored for them); any other type, subcategory, persona, role, grading, or `plan=counted` lists sessions only; dates, plan week and search apply to both. An unknown `plan` value is dropped by the schema; a plan filter without a plan is ignored.
- **Rationale**: D-486, D-488; the address stays shareable and lenient as in 008 (R6).
