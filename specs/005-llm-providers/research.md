# Research: AI providers per job

## R1. Where the person's AI choices live (D-063)

- **Decision**: personal `ai.yaml` in the folder of the app config file (`resolveConfigPath`'s
  directory: `INTERVIEW_PREP_CONFIG`'s folder, else `$XDG_CONFIG_HOME/interview-prep`, else
  `~/.config/interview-prep`). It overrides `config/ai.yaml` field by field per job.
- **Rationale**: D-010's reasoning (no personal settings in git); E2E isolation comes for free
  because E2E already points `INTERVIEW_PREP_CONFIG` into a temp folder.
- **Alternatives**: write `config/ai.yaml` (dirty repo, lost on pull); library folder (AI choice is
  a machine setting, not content); a key inside `config.yaml` (mixes two schemas in one file).

## R2. Claude command lines

- **Decision**: base `claude -p --safe-mode --tools <"" | WebSearch,WebFetch>
  --disable-slash-commands --no-session-persistence --model <id> --effort <level>
  --system-prompt <text>`; one-shot adds `--output-format json --json-schema <compact JSON>`;
  conversations add `--input-format stream-json --output-format stream-json --verbose
  --include-partial-messages`. Never `--bare` (it switches auth to API keys). The prompt goes on
  stdin; for conversations each turn is `{"type":"user","message":{"role":"user","content":…}}`.
- **Rationale**: open-language's proven command (`claude_code/command.py`) plus the research web
  tools from the architecture. `--safe-mode` disables CLAUDE.md, plugins, hooks and MCP.
- **Verified** 2026-12-21 with claude 2.1.353: one-shot JSON output is one JSON object with
  `type: "result"`, `structured_output` and `result`; a two-turn session emits `system/init`,
  `stream_event` `content_block_delta`/`text_delta`, `assistant`, `rate_limit_event`, and one
  `result` per turn (fixtures `claude-schema-ok.json`, `claude-session-two-turns.ndjson`).
- **System prompt in argv**: the system prompt comes from a repository prompt file, not from the
  user, so it may appear in argv; user content (answers, transcripts) never does.

## R3. Antigravity command lines (D-064, D-067)

- **Decision**: `agy -p= --model <family> --effort <level> --input-format stream-json --output-format
  stream-json --sandbox --disable-slash-commands --settings
  '{"permissions":{"deny":["command(*)","read_file(*)","write_file(*)","read_url(*)","execute_url(*)","download_url(*)","mcp(*)"]}}'`,
  plus `--json-schema <compact JSON>` for one-shot. Stdin: one line per message,
  `{"event":"user","message":{"role":"user","content":…}}`. The first message starts with
  `<instructions>\n<preamble>\n\n<system>\n</instructions>\n\n` then the prompt. Each process runs
  with `cwd` set to a fresh `mkdtemp` folder (mode 0700) under `os.tmpdir()/interview-prep-agy/`,
  removed afterwards. `FORBIDDEN_FLAGS`: `--add-dir --dangerously-skip-permissions --continue -c
  --conversation -r --resume --agent --project --new-project --remote-agent --remote-control
  --prompt-interactive -i --mode --log-file --print-timeout --hub --server`.
- **Effort** (verified 2026-12-21, free: refused or empty-stdin runs make no model call): `agy`
  accepts `--model gemini-helium --effort low` and its `init` names the family id; it refuses
  `--effort max` for a family without it ("gemini-helium has no \"max\" effort (available: …)")
  and a suffixed id with a different effort ("conflicts with --effort"). Both refusals map to
  `model_not_offered` (fixtures `agy-effort-not-offered`, `agy-family-init-no-result`).
- **Verified** 2026-12-21 with agy 1.6.1: one-shot with schema emits `init` (model id),
  `step_update` steps (text answer, then a second `user_input` and the JSON answer) and a
  `result` with `status: SUCCESS` and `structured_output`; a two-turn conversation in one process
  emits `init` once and one `result` per turn; the process exits when stdin closes.
- **Alternatives**: one process per turn with history replay (slower, more usage); joining the
  effort into the model id (`gemini-4-hydrogen-high`) without `--effort`, as open-language did
  (works, but contradicts constitution V's "called with --effort").

## R4. Process seam

- **Decision**: `CliSpawner.spawn(argv, { cwd, env }) → CliProcess { write(text), endInput(),
  lines: AsyncIterator<string>, exit: Promise<{ code, notFound }>, kill() }`. The real spawner
  wraps `child_process.spawn(argv[0], argv.slice(1), { shell: false, stdio: ['pipe','pipe','ignore'] })`
  and `readline`. `runToEnd(process, stdin, timeoutMs)` collects lines, kills at the deadline
  (`SIGTERM`, then `SIGKILL` after 2 s) and reports `timedOut`. `LineReader.until(predicate,
  timeoutMs)` serves conversation turns. The environment drops `ANTHROPIC_*`, `CLAUDE_CODE_*`,
  `CLAUDECODE`, `GEMINI_*`, `GOOGLE_GENAI_*`, `GOOGLE_API_KEY`, `GOOGLE_APPLICATION_CREDENTIALS`.
- **Tests**: adapters get a fake spawner replaying fixtures; the real spawner is tested with
  `process.execPath -e …` children (echo, hang, exit codes, missing executable), never `claude`
  or `agy`.

## R5. Fixtures

Recorded once with tiny real calls on 2026-12-21 (outside tests, scrubbed of ids and paths) and
copied from open-language for failure shapes: `claude-schema-ok.json`,
`claude-session-two-turns.ndjson`, `claude-auth-failed`, `claude-rate-limit-rejected`,
`claude-model-404`, `claude-garbage`; `agy-schema-ok`, `agy-session-two-turns`,
`agy-not-signed-in`, `agy-unknown-model`, `agy-usage-limit`, `agy-unreachable`,
`agy-provider-error`, `agy-tool-denied`. A first line starting with `#` is a comment (not JSON,
skipped by the parsers).

## R6. Failure classification

| Kind | Claude | Antigravity |
|------|--------|-------------|
| `not_installed` | spawn ENOENT | spawn ENOENT |
| `not_signed_in` | assistant `error: authentication_failed`; result text "not logged in" / "/login" | result error contains "not logged into antigravity", "not signed in", "unauthenticated" |
| `usage_limit` | `rate_limit_event` `rejected`; assistant `error: rate_limit`; result text "usage limit" | "exhausted your quota", "usage limit reached", "individual quota reached", "resource_exhausted" |
| `model_not_offered` | result `api_error_status: 404` | "is not recognized as a known model", "has no … effort", "conflicts with --effort"; or the model+effort pair is missing from `agy models` before the call |
| `timeout` | deadline passed | deadline passed |
| `invalid_output` | no `structured_output` and `result` not JSON, or zod rejects | no init naming the model, a tool step, empty answer, or zod rejects |
| `crashed` | no result line; other `is_error` results | no result; other error results (detail = first error line) |

Messages name the provider ("Claude Code CLI", "Antigravity CLI") and a next step. No kind
triggers a retry or a different provider.

## R7. Status without a model call

- Claude: `claude --version` (→ "2.1.353"), `claude auth status --json` (`loggedIn` only read; no
  account detail kept). Installed = `--version` ran.
- Antigravity: `agy --version`, `agy usage` (exit 0 with tab rows → signed in; a row at `0%`
  → usage limit message; otherwise not signed in), `agy models` (rows `id\tlabel`; the
  "Fetching available models..." header and blank lines skipped). Each runs in a fresh workspace.
- Both providers checked in parallel; 10 s cap each; cached until "Refresh status".
- Models: an id ending in `-<effort>` (none, low, medium, high, xhigh, max) is family + effort;
  the family label is the label without its trailing ` (…)`. Ids without an effort suffix are
  ignored in v1 (none exist today).

## R8. Settings files

- `config/ai.yaml`: `jobs.<job>: { provider, model, effort }` for all six jobs. Read per request
  (tiny), validated; an invalid or missing job falls back to `DEFAULT_JOB_SETTINGS` (equal to the
  file, asserted by a test) and is reported.
- Personal `ai.yaml`: same shape, each field optional. Merged field by field. Rejected fields
  (unknown provider, bad effort for the provider, Gemini for research, a model that does not match
  `^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$`) are reported with `file` and `field` and ignored. Unknown
  keys and jobs ignored and kept.
- Save: `yaml` `Document.setIn(['jobs', job], {provider, model, effort})` as a flow map, written
  with 001's atomic `writeAppConfig` (temp file + rename, symlink kept). A personal file that is
  not valid YAML is never overwritten (409 `config_invalid`).

## R9. Prompts

- Files `prompts/<folder>/<name>.md`; id `<folder>/<name>`. Front matter (YAML only, 002's
  `parseFrontMatter`): `job` (one of the six jobs or `system`), `description` (non-empty),
  `variables` (list of identifiers, default empty). Body placeholders `{{name}}`.
- Load errors name the file and field: missing/invalid front matter fields, a placeholder not
  declared. Render errors: a declared variable not given, or an extra one given.
- `prompts/system/test.md` is the Test button's system prompt; the Test message is the fixed
  short user text "Connection check." with schema `{ reply: string }`.

## R10. Fake provider

- `FakeProvider(script)`: `complete` returns `script.complete[promptId]` (validated with the
  request's schema), or throws `AiFailure` when the entry is `{ fail: kind }`; `openConversation`
  streams `script.conversation[promptId]` replies in order, word by word. Unknown prompt id →
  `crashed` "no scripted answer". `calls` records every request.
- Test mode: `AI_PROVIDER=fake`; the server uses the default script (Test prompt answers
  `{ reply: "ok" }`), optionally extended by `AI_FAKE_SCRIPT` (path to YAML) for later features'
  E2E. Fake statuses: both CLIs installed and signed in, version "fake"; Gemini models
  `gemini-4-hydrogen-{low,medium,high,xhigh}` and `gemini-helium-{low,medium,high,xhigh}`.

## R11. Live check

`npm run smoke:ai` (`tsx scripts/smoke-ai.ts`) builds the real runtime and tests each job's
current setting once; it is not part of `test:all` and is documented in quickstart.
