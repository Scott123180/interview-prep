# API: Coach chat (015)

JSON unless noted; errors are the shared `ApiError`. Without a library, writes answer 409
`no_library` and GET /api/coach answers `library: false`.

| Method | Path | Body | Answer |
|--------|------|------|--------|
| GET | `/api/coach` | — | `CoachHome` (conversations newest first, with issues) |
| POST | `/api/coach/context` | `{ mode, subject, sources, conversation? }` | `ContextSummary` (what the next message would send; `unchanged` when the conversation last received the same text) |
| POST | `/api/coach/conversations` | `{ mode, subject, sources, message }` | NDJSON `CoachEvent`s; 422 `validation_failed` (message 1-4,000; debrief without session; prep without question); 404 `not_found` (unknown session or question) |
| GET | `/api/coach/conversations/:id` | — | `ConversationView`; 404; 422 `invalid_file` with the issue |
| POST | `/api/coach/conversations/:id/messages` | `{ message, sources }` | NDJSON; 409 `coach_busy` ("The coach is still answering."); 404 |
| POST | `/api/coach/conversations/:id/retry` | — | NDJSON resending your last message; 409 `nothing_to_retry` |
| POST | `/api/coach/conversations/:id/stop` | — | `{ stopped: boolean }` |
| DELETE | `/api/coach/conversations/:id` | — | `{ deleted: id }`; 409 `coach_busy` |
| POST | `/api/coach/conversations/:id/proposals/:pid/apply` | `{ basis }` | `ConversationView`; 409 `stale` (014's message), 409 `not_pending`, 409 `no_change`, 404 `not_found` (no plan) |
| POST | `/api/coach/conversations/:id/proposals/:pid/dismiss` | — | `ConversationView`; 409 `not_pending` |
| POST | `/api/coach/conversations/:id/proposals/:pid/undo` | — | `ConversationView` after 012's undo; its 409s pass through |
| GET | `/api/today` | — | `TodayView` + `coach.checkInDue` |

NDJSON stream: first `conversation` (your message saved), then `text` pieces (never the
proposal block), then `done` or `failed`. A stop ends with `done` (the stopped reply saved).

## Server module interfaces

- `coach/index.ts`: `createCoachService(options)`, `CoachService` (`home`, `context`, `start`,
  `send`, `retry`, `stop`, `get`, `remove`, `apply`, `dismiss`, `undo`, `lastCheckIn`).
- `plan/index.ts`: `PlanService` gains `proposalPreview({ summary, changes }): Promise<CoachPlanCheck>`
  (`{ state: 'ok', preview, warnings } | { state: 'invalid', problem, warnings } | { state: 'no-plan' }`)
  and `applyProposal({ summary, changes, basis }): Promise<{ view: PlanView; changeId: string }>`;
  The coach reads the plan through the existing `view()` and, for a check-in with a current week,
  `catchUp()` (only available options' labels and summaries); no extra `planContext()` is needed.
