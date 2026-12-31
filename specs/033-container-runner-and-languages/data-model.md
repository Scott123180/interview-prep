# Data model: Container runner and more languages

## Language

`python | typescript | javascript | java | cpp | go | ruby` (`LANGUAGES`, in this order).

| Language | Name | Solution file (session and run folder) | Image |
|----------|------|----------------------------------------|-------|
| python | Python | `solution.py` | python |
| typescript | TypeScript | `solution.ts` | node |
| javascript | JavaScript | `solution.js` (Node detects the ES module syntax) | node |
| java | Java | `Solution.java` | java |
| cpp | C++ | `solution.cpp` | cpp |
| go | Go | `solution.go` | go |
| ruby | Ruby | `solution.rb` | ruby |

## CodingProblem (`coding:` block of a question file)

Input, new form:

| Key | Type | Rule |
|-----|------|------|
| `signature` | string | `name(p: T, …) -> R`; name and params identifiers not reserved in any language; types from R4 |
| `todo` | string, optional | one line, the starters' comment (default "Write your solution here.") |
| `starters` | map language → code, optional | hand-written starter replacing the generated one |
| `examples`, `hidden`, `constraints`, `hints`, `complexity`, `compare` | as 021 | each test's `args` matches the parameter count and types |

Input, 021 form (still valid): `function` + `languages: { python?, typescript? }` each
`{ signature, starter }`; no `signature` key. Exactly one of `signature` or `function` is given.

Output (after parsing):

| Field | Type |
|-------|------|
| `function` | string |
| `signature` | `Signature \| null` (null for the 021 form) |
| `languages` | partial map language → `{ signature, starter }`: all seven for the new form |
| others | as 021 |

`Signature = { name, params: { name, type: TypeRef }[], returns: TypeRef }`,
`TypeRef = { kind: 'int'|'long'|'double'|'bool'|'string' } | { kind: 'list', of: TypeRef } | { kind: 'map', of: TypeRef }`.

The question summary and the coding problem view carry `languages` as the same partial map; the
view adds `signature: string | null` (the neutral line) for prompts.

## Config: `config/coding.yaml` (read only)

| Key | Default | Range | Meaning |
|-----|---------|-------|---------|
| `silence_nudge_seconds` | 60 | 15-600 | as 021 |
| `timeout_seconds` | 5 | 1-60 | the program's run, from the start marker |
| `compile_timeout_seconds` | 20 | 5-120 | compile step (Java, C++, Go) |
| `memory_mb` | 256 | 32-4096 | the program's heap; the container gets twice this |
| `output_kb` | 64 | 4-4096 | as 021 |
| `processes` | 128 | 16-1024 | container pids limit |
| `cpus` | 1 | 0.25-16 | container CPU limit where supported |
| `scratch_mb` | 128 | 16-1024 | `/tmp` tmpfs size |
| `runtime` | auto | auto, podman, docker | which container tool |

## Config: `config/coding-images.yaml` (read only)

```yaml
images:
  python: { label: Python 3.13, size_mb: 48, pull: docker.io/library/python@sha256:… }
  go:     { label: Go 1.25, size_mb: 263, build: go.Containerfile }
```

Each entry has `label`, `size_mb` and exactly one of `pull` (a reference ending `@sha256:<64 hex>`)
or `build` (a file in `config/coding-images/` whose `FROM` lines are digest-pinned).

## Views (API, camelCase)

`ContainerRuntimeView = { tool: 'podman'|'docker'|null, version: string|null, rootless: boolean,
cpuLimit: boolean, ready: boolean, message: string, command: string|null }`

`CodingImageView = { id, label, languages: Language[], sizeMb, state: 'ready'|'missing'|'setting_up'|'failed', message: string|null }`

`CodingSetupView = { running: boolean, done: number, total: number, current: string|null, error: string|null }`

`RuntimesView = { runtime: ContainerRuntimeView, languages: Record<Language, { available, version, message }>, images: CodingImageView[], setup: CodingSetupView }`

## Session folder

`solution.<ext>` per language as above; `session.md` `coding.language` accepts every language;
old sessions (Python, TypeScript) read unchanged.

## State: image

`missing → setting_up → ready | failed`; `failed → setting_up` on retry; Check again re-reads
`ready`/`missing` from the tool.
