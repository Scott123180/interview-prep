# API: solo coding (036)

All JSON, camelCase. Errors as `{ error: { code, message, field? } }`.

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/api/solo/problems` | — | `SoloProblemsView`: `{ problems: SoloProblemRow[], patterns: {id,name,total,solved}[], level: {id,name} \| null, library: bool }` |
| GET | `/api/solo/problems/:questionId` | — | `SoloProblemView`: `{ problem: CodingProblemView & { pattern, whyAsked?, complexity? hidden until approach/submit }, status, attempts: SoloAttemptSummary[], attempt: SoloAttemptView \| null (the open one), hasReference }` |
| POST | `/api/solo/attempts` | `{ question, language, code, timer, elapsedMs }` | 201 `SoloAttemptView` (folder written) |
| GET | `/api/solo/attempts/:id` | — | `SoloAttemptView` (read-only views too) |
| PUT | `/api/solo/attempts/:id/code` | `{ language, code, elapsedMs }` | `{ savedAt }` |
| PUT | `/api/solo/attempts/:id/timer` | `{ timer }` | `SoloAttemptView` |
| POST | `/api/solo/attempts/:id/run` | `{ mode, language, code, elapsedMs }` | `{ result: RunResult, attempt: SoloAttemptView }`; 409 `run_busy` |
| POST | `/api/solo/attempts/:id/hints` | `{ elapsedMs }` | `SoloAttemptView`; 409 `no_more_hints` |
| POST | `/api/solo/attempts/:id/approach` | `{ elapsedMs }` | `SoloAttemptView` |
| POST | `/api/solo/attempts/:id/reference` | `{ elapsedMs }` | `SoloAttemptView` with `reference`; 409 `submit_first`; 404 `no_reference` |
| POST | `/api/solo/attempts/:id/review` | `{}` | `SoloAttemptView` with `review`; 502 `ai_failed`; 409 `submit_first` (needs a Submit); 409 `run_busy` while one runs |

`SoloAttemptView`: `{ id, question, status: active|completed, result: solved|solved-with-help|not-solved, language, timer, timeMs, code: {lang: text}, runs, submits, lastRun, solved, hints: HintUse[], hintCount, approachShown: bool, unlocked: bool (approach or a submit: all hints and complexity readable), allHints?: string[] (when unlocked), complexity?: {time,space} (when unlocked), reference?: string (once shown), referenceSeen: bool, review?: SoloReview, reviewAi: {provider, model, effort} (what Review would use) }`.

Codes: `not_found` 404 (question or attempt), `not_runnable` 422 (question without a coding block),
`language_unavailable` 400, `validation_failed` 422 (file unreadable), `no_library` 409; `not_interview` 409 from the practice session routes for a solo file.

History: `HistoryEntry.solo: { problem, result, language, timeMs, hints } | null`;
type option `{ id: 'solo-coding', name: 'Solo coding' }`. Trends: `TrendsView.solo:
{ solved, attempts, byPattern: {id,name,solved}[], firstSubmitRate: number|null, medianSolveMs: number|null, hintsPerSolve: number|null }`.
