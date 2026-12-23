# Research: Coding round (021)

## R1. One session system for two round kinds (the round seam)

- **Decision**: `createLiveSession` takes an optional `round: Round` instead of 020's `design`
  dependency. `Round` (in `apps/server/src/practice/round.ts`) has: `promptId`, `open(question)`,
  `afterAnswer(answer, clock) → { step, message, commit(answerNumber) }`, `turnKind(step, marker)`,
  `onReply(kind, marker)`, `resumeContext()`, `setPhase(id, atMs)`, `finish()` (before the session
  ends), `frontMatter()` and `view(elapsedMs)`. The design round (020) becomes `createDesignRound`
  wrapping its existing state and prompts; the coding round is `createCodingRound`. Round-specific
  operations (save the board, save code, run, hint, nudge) live on the round objects and go through
  a new `liveSession.update(fn)` (refuses when the session is not active, persists after) and
  `liveSession.interject(text)` (an interviewer follow-up while waiting for an answer).
- **Rationale**: 020 added six `if (design)` branches; a second kind would double them. The seam
  keeps 006's state machine untouched for behavioral sessions and lets 020's tests prove the design
  path did not change.
- **Alternatives**: more `if (coding)` branches (rejected: `liveSession.ts` already 424 lines); a
  separate coding session type (rejected by the task: extend 006).

## R2. The runner's sandbox

- **Decision**: `apps/server/src/coding/runner.ts` spawns one child per run:
  - a fresh `mkdtemp(os.tmpdir()/interview-prep-run-)` holding only `solution.<ext>` and the harness
    file, removed in `finally`;
  - `cwd` = the temp dir, `env` = `{ PATH: '/usr/local/bin:/usr/bin:/bin', HOME: <tmp>, LANG:
    'C.UTF-8' }`, `detached: true` (own process group), `stdio: ['pipe', 'pipe', 'pipe']`;
  - wall-clock timer (5 s, `config/coding.yaml`, tests 1–1.5 s): `process.kill(-pid, 'SIGKILL')`
    kills the whole group (plain `child.kill` on Windows);
  - output cap: stdout and stderr together, 64 KB; past it the group is killed and the status is
    `output_limit`; per-test printed output is capped at 4 KB by the harness;
  - **Node** (TypeScript): `node --permission --allow-fs-read=<tmp> --allow-fs-write=<tmp>
    --max-old-space-size=256 --disable-warning=ExperimentalWarning --stack-size=2000 harness.mjs`.
    Verified with `node --help` on Node 25.2.1: without `--allow-net`, `--allow-child-process`,
    `--allow-worker`, `--allow-addons`, `--allow-wasi` those are denied (`ERR_ACCESS_DENIED`; `fetch`
    to 127.0.0.1 fails with "fetch failed"); writes and reads outside the temp dir fail. Types are
    stripped by Node itself (no type check).
  - **Python**: `python3 -I -S -X utf8 harness.py`. The harness, before loading the solution, sets
    `RLIMIT_AS` to 512 MB when `resource` exists (Linux, macOS), and installs a `sys.addaudithook` that raises `PermissionError` on `socket.*`,
    `subprocess.Popen`, `os.system`, `os.exec`, `os.posix_spawn`, `os.spawn`, `os.fork`,
    `os.forkpty`, `pty.spawn`, `ctypes.dlopen` and `open` for writing outside the temp dir; it also
    replaces `socket` and `subprocess`/`_posixsubprocess` in `sys.modules` with stubs that raise on
    import use.
- **Honesty**: this is best-effort process isolation for the person's own code on their own machine,
  not a security boundary against hostile code (an audit hook can be bypassed from Python; Node's
  permission model has documented gaps). Logged as D-350 (flag review).
- **Alternatives**: containers / firejail / bubblewrap (not installed by default, heavy); `vm`
  module (no isolation, same process); WebAssembly Python (large download, offline issue).

## R3. Harness protocol

- **Decision**: the runner writes one JSON line on the child's stdin: `{ nonce, fn, compare, tests:
  [{ args, expected }] }`, then closes it. The harness reads stdin fully before loading the user's
  code (so the code cannot read the hidden tests or the nonce from stdin; nothing is written to
  disk but the code and the harness). For each test it deep-copies the args, captures printed output
  (capped), calls the function, times it with a monotonic clock, normalizes the result (Python:
  tuples → lists, JSON round trip; Node: JSON round trip) and compares with `expected` (`exact`:
  deep equality; `unordered`: equal after sorting both lists by their JSON text). It prints one line
  per test: `@@<nonce> {"i":0,"passed":true,"actual":"[[1,6]]","stdout":"","error":null,"ms":0.12}`;
  a load failure prints `@@<nonce> {"load":"SyntaxError: …"}`. Any other stdout/stderr is the
  program's top-level output. The runner keeps results received before a timeout, marks the test in
  progress as timed out and the rest as not run.
- **Rationale**: comparison inside the harness avoids shipping big values through the pipe; the
  nonce stops printed text from forging results by accident.
- **Alternatives**: result file in the temp dir (user code can write there under Node); comparing in
  the server (values could be huge).

## R4. Problem format: an optional `coding:` block on questions

- **Decision**: questions gain an optional `coding:` block (zod `CodingProblemSchema` in
  `packages/shared/src/coding.ts`, file keys snake_case): `function` (identifier),
  `languages.python|typescript: { signature, starter }` (both required), `examples` (1–10) and
  `hidden` (1–30) of `{ args: [...], expected }` (any YAML/JSON values, optional `name`),
  `constraints` (strings), `hints` (3–4 strings, escalating), `complexity: { time, space }`
  (optional), `compare: exact | unordered` (default exact). The old 002 fields `starter_code` and
  `tests` stay as they are (D-032) and are unused by the runner. Questions with a `coding:` block
  are the only ones planned for coding rounds.
- **Rationale**: one file per question keeps the question bank, search and import working; a
  separate problems/ type would duplicate titles, levels and signals.
- **Alternatives**: a `problems/` file type (rejected above); reuse `tests` (string-typed, no hidden
  split).

## R5. Editor: CodeMirror 6, lazy

- **Decision**: `codemirror` (basicSetup), `@codemirror/lang-python`, `@codemirror/lang-javascript`
  (TypeScript mode), `@codemirror/commands` (`indentWithTab`), `@codemirror/state`,
  `@codemirror/view` — MIT. Only `apps/web/src/coding/editor/CodeMirrorEditor.tsx` imports them,
  loaded with `React.lazy` (own chunk) by `LazyEditor`. With `indentWithTab`, CodeMirror's own rule
  applies: Escape then Tab moves focus out (its documented a11y escape); a hint under the editor
  says so. Read-only mode (`EditorState.readOnly`, `EditorView.editable.of(false)`) serves History
  and the report. Component tests mock the module with a textarea; E2E types with
  `keyboard.insertText` into the real editor.
- **Alternatives**: Monaco (heavy, workers, CDN by default); a textarea (no highlighting, no a11y
  indentation).

## R6. Phases shared with 020

- **Decision**: `packages/shared/src/phases.ts` holds the generic timebox logic (`PhaseDef`,
  `phaseBudgetsMs(defs, baseMinutes, length)`, `phaseUsage`, `roundPhases(...)`, `PhaseView`);
  `design.ts` keeps its API on top of it. Coding phases: Clarify 5, Approach 5, Code 20, Test 7,
  Complexity 3, Wrap-up 5 (45 min), scaled like 020. The web `PhaseTracker` (design module) takes
  `phases` and `suggested` instead of a `DesignView`, and the coding layout reuses it.

## R7. Silence nudge

- **Decision**: the browser tracks the last activity (editor change, language switch, run, hint,
  answer typed or sent, recording, phase change, interviewer reply end). A pure
  `silenceState(lastActivityAt, now, thresholdMs, blocked)` decides; `useSilence` ticks every
  second with an injectable clock. When due (not blocked: interviewer replying, a run in progress,
  paused, ended, the answer box focused with text, already nudged in this silence), it calls
  `POST /sessions/:id/nudge`. The server refuses unless the session waits for an answer, is not busy
  or paused and no run is in progress, then adds the next template line as an interviewer follow-up
  and records `at_ms`. The next answer's message tells the interviewer "You nudged the candidate
  after a silence: <line>". The tag "Silent m:ss" shows after 10 s of silence.

## R8. Final evaluation and grading

- **Decision**: `round.finish()` runs before an ended session is saved (End or the closing turn):
  when the code changed since the last Submit (or there was none), the coding round runs all tests
  on the current language's code and stores it as `final` with `auto: true`. Grading: the grader
  request's new `coding` variable (`prompts/grader/coding.md`) holds the problem title, language,
  numbered final code, final results, hints, nudges and phase timeline. `GradeSchema` gains optional
  `codeComments: [{ line, comment }]` and `complexity` (string) and reuses `phases`. `checkCoding`
  builds `report.coding` (language, code, tests summary, visible results, hints, complexity comment
  and reference, line comments with line numbers kept only inside the code, phase review) and caps
  the `independence` dimension at `max(1, 5 − hints)`.

## R9. Tailored hints

- **Decision**: `POST /sessions/:id/hints` reveals the next rung. Rungs 1–2 return the problem's
  text. Rung ≥ 3 calls `ai.forJob('coach').complete({ promptId: 'coach/coding-hint', schema: {
  hint } })` with the problem, the current code, the latest run summary and the prepared hint;
  timeout 60 s. On any failure the prepared hint is used with `source: prepared` and a note.

## R10. Python discovery

- **Decision**: `findPython()` tries `INTERVIEW_PREP_PYTHON`, then `python3`, then `python` on the
  server's PATH, runs `--version` (≥ 3.8) once and caches it; `GET /api/coding/runtimes` reports
  `{ python: { available, version, message }, typescript: { available: true, version } }`. Missing →
  `message: "Python not found. Install Python 3 (python3 on your PATH) or set INTERVIEW_PREP_PYTHON,
  then reload. TypeScript works without it."`; a run returns status `runtime_missing`.
