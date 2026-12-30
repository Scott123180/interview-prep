# Data model: Coding round (021)

Schemas are zod in `packages/shared/src/coding.ts` unless noted. File keys snake_case (D-031), API
keys camelCase.

## Language

`LANGUAGES = ['python', 'typescript']`; names "Python", "TypeScript"; solution files
`solution.py`, `solution.ts`. Default language: python.

## CodingProblem (question front matter key `coding`, optional)

| Key | Type | Rules |
|-----|------|-------|
| function | string | identifier `^[A-Za-z_][A-Za-z0-9_]*$` |
| languages.python / languages.typescript | `{ signature: string, starter: string }` | both languages required, non-empty |
| examples | CodingTest[] | 1–10, visible |
| hidden | CodingTest[] | 1–30, never sent to the browser or the interviewer |
| constraints | string[] | default [] |
| hints | string[] | 3–4, escalating (nudge, approach, pseudocode[, near-solution]) |
| complexity | `{ time: string, space: string }` | optional reference |
| compare | `exact` \| `unordered` | default exact; unordered sorts list results by JSON text |

CodingTest: `{ name?: string, args: unknown[], expected: unknown }`. Errors name the file and field
(`coding.languages.python.starter`).

API `Question.coding` (camelCase) mirrors it minus `hidden` (API carries `hiddenCount`).

## Coding phases (constant `CODING_PHASES`, base 45 min)

| id | name | min |
|----|------|-----|
| clarify | Clarify | 5 |
| approach | Approach | 5 |
| code | Code | 20 |
| test | Test | 7 |
| complexity | Complexity | 3 |
| wrap-up | Wrap-up | 5 |

Budgets and states use the generic `roundPhases` (packages/shared/src/phases.ts), as in 020.

## RunTestResult / RunResult

RunTestResult: `{ name, input (display, ≤ 500 chars), expected (display), actual (display or null),
passed, stdout (≤ 4 KB), error (or null), ms }`.

RunResult:

| Field | Type | Notes |
|-------|------|-------|
| mode | run \| submit | |
| language | Language | |
| status | completed \| timeout \| output_limit \| memory \| load_error \| crashed \| runtime_missing | |
| message | string \| null | plain explanation for non-completed statuses |
| tests | RunTestResult[] | visible tests only |
| passed / total | int | visible |
| hidden | `{ passed, total }` \| null | submit only |
| output | string | top-level stdout/stderr, ≤ 8 KB kept |
| durationMs | int | wall clock |
| atMs | int | elapsed session time |
| auto | boolean | true for the evaluation run at the end |

## CodingFrontMatter (`session.md` key `coding`, optional)

| Key | Type |
|-----|------|
| language | Language |
| phase | CodingPhaseId |
| timeline | `{ phase, at_ms }[]` (min 1) |
| hints | `{ rung, at_ms, text, source: prepared \| tailored }[]` |
| nudges | int[] (at_ms) |
| runs | int (count of Run and Submit presses) |
| last_run | RunRecord \| absent |
| final | RunRecord \| absent |

RunRecord: snake_case RunResult (`duration_ms`, `at_ms`, `hidden_passed`, `hidden_total`), tests
with values cut to 500 chars and stdout to 1,000.

## CodingView (`SessionView.coding`)

| Field | Type |
|-------|------|
| problem | `{ id, title, difficulty?, statement, function, languages, examples (display), constraints, hintCount }` \| null (question gone) |
| language | Language |
| code | `{ python?: string, typescript?: string }` (saved files) |
| phase, phases, suggested | as 020 with coding phase ids |
| hints | `{ rung, atMs, text, source }[]` |
| nudges | int[] |
| lastRun, final | RunResult \| null |
| running | boolean |
| silenceMs | int (config) |

## Live coding state (server memory, `practice/codingRound.ts`)

timeline, suggested, language, code per language, sent hashes (code, results), pending nudges
(since last answer), hints, nudges, runs, lastRun, final, the code hash at the last submit, running
flag. Transitions:

```text
create ─▶ phase=clarify, language=python, code=starters (not written until first save)
saveCode(lang, code) ─▶ language=lang, code[lang]=code, solution file written
run(mode) ─▶ running; result ─▶ lastRun (and final when submit); runs += 1
hint() ─▶ hints += { rung = hints+1 } (refused past the last rung)
nudge() ─▶ transcript += follow-up, nudges += at_ms, pending += line
answer ─▶ message gets phase, code if hash changed, run summary if changed, pending nudges; pending cleared
finish() ─▶ final = submit run (auto) when code changed since last submit
```

## ReportCoding (`report.coding`, feedback front matter `coding`)

| Field | Type |
|-------|------|
| language | Language |
| code | string (final code) |
| tests | `{ passed, total, hidden_passed?, hidden_total?, status, results: { name, passed, expected, actual }[] }` |
| hints | `{ rung, at: seconds, source }[]` |
| complexity | `{ comment: string, reference?: string }` |
| comments | `{ line: int ≥ 1, comment }[]` (≤ 12, each ≤ 300 chars) |
| phases | as 020's review rows |
| independence_cap | int (5 − hints, min 1) |

## CodingConfig (`config/coding.yaml`, read-only)

`silence_nudge_seconds` (default 60, 15–600), `timeout_seconds` (5), `memory_mb` (256 for Node,
512 address space for Python), `output_kb` (64).
