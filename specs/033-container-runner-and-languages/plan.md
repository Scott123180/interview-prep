# Implementation Plan: Container runner and more languages

**Branch**: `033-container-runner-and-languages` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Replace 021's host runner with a container runner: every Run and Submit starts a fresh, locked-down
container (Podman preferred, Docker supported, one interface) from a per-language image pinned by
digest, with the code mounted read-only and the run's results read back through 021's nonce-marked
protocol. Add JavaScript, Java, C++, Go and Ruby next to Python and TypeScript. Problems declare a
language-neutral signature once (`minRooms(meetings: int[][]) -> int`); signatures, starters and
the typed languages' call glue are generated from it. Comparison and value display move from the
harnesses into the server so all seven languages compare alike. Settings gets a Code runner
section with the runtime's status, the images and a one-press setup with progress; a
`npm run coding:images` script does the same from the terminal.

## Technical Context

**Language/Version**: TypeScript strict (Node ≥ 22.18, the dev machine runs 25) for the server and
web app; harnesses in Python 3.13, Node 24 (TypeScript type stripping, JavaScript), Java 25, C++20
(GCC 14), Go 1.25 and Ruby 3.4, each inside its image.

**Primary Dependencies**: Hono, React, zod 4, CodeMirror 6. New web dependencies:
`@codemirror/lang-java`, `@codemirror/lang-cpp`, `@codemirror/lang-go`, `@codemirror/legacy-modes`
(Ruby). No new server dependencies: Podman and Docker are driven through their CLIs.

**Storage**: files. `config/coding.yaml` gains runner keys; new `config/coding-images.yaml` and
`config/coding-images/*.Containerfile`. Session folders gain `solution.js`, `Solution.java`,
`solution.cpp`, `solution.go` and `solution.rb`.

**Testing**: Vitest (unit, integration, a small set of real-container tests), Playwright headless.
The fake AI provider throughout; no AI CLI is started.

**Target Platform**: Linux and macOS developer machines with Podman (rootless preferred) or Docker.

**Project Type**: web application (`apps/server`, `apps/web`, `packages/shared`).

**Performance Goals**: a correct solution's run returns within 2 s per language (SC-002); measured
fresh-container latency: Python 0.2 s, Go 0.35 s, Java 0.5 s, C++ 0.8 s (research R3).

**Constraints**: full suite < 300 s with zero skips; real-container tests few and parallel; no
image pull or build inside a run or a test.

**Scale/Scope**: 7 languages, 6 images (TypeScript and JavaScript share Node), 7 seed problems.

## Constitution Check

| Principle | Check |
|-----------|-------|
| I. Spec-first | Spec, clarifications D-517 to D-521, this plan, tasks, analyze, converge. |
| II. TDD, fast | Tests first per task. Command construction, detection parsing, signatures, glue and comparison are unit tests without containers. Real-container tests: one runner file (limits and errors) and the seed matrix (7 problems × 7 languages), all concurrent; they fail with a setup message when the tool or an image is missing (D-356 pattern). |
| III. Headless E2E | The coding journey adds a language switch; Settings journey checks the Code runner section. Headless only. |
| IV. Files | Images and limits are YAML config; Containerfiles in the repo; problems stay Markdown front matter with a schema that names file and field. |
| V. AI behind interfaces | Untouched; the runner is not an AI capability. |
| VI. Suggestions | Not applicable (no inference). |
| VII. Simple, accessible UI | One primary action per section (Set up languages), labelled progress bar, status in words, works at 360 px. |
| VIII. Small, typed modules | `coding/` keeps a public `index.ts`; new files per concern (detect, images, command, languages, glue, collect, runner). Two harness generators exceed 30 lines (see Complexity Tracking). |
| IX. Review | analyze, code-review, converge. |

Gate: pass.

## Project Structure

### Documentation (this feature)

```text
specs/033-container-runner-and-languages/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
packages/shared/src/
├── coding.ts            # LANGUAGES (7), names, files; problem schema (neutral + legacy); views
├── codingTypes.ts       # NEW: neutral signature parser, type checks, per-language rendering, starters
└── codingCompare.ts     # NEW: result comparison (exact / unordered, float tolerance) shared by runner tests
apps/server/src/coding/
├── config.ts            # coding.yaml (+ runtime, compile timeout, processes, cpus, scratch) and coding-images.yaml
├── detect.ts            # NEW: find Podman / Docker, parse `info`, rootless, CPU controller
├── images.ts            # NEW: image catalog, state on this machine, setup (pull / build) with progress
├── command.ts           # NEW: `run` arguments for a run container (pure)
├── languages.ts         # NEW: per language: image, files, compile and run script
├── glue.ts              # NEW: generated call code for Java, C++ and Go
├── collect.ts           # protocol reading from 021's runner (start / compile markers added)
├── runner.ts            # REWRITTEN: container runner + outcome; host runner removed
├── service.ts           # NEW: coding service: runner, status view, setup, check again, straggler cleanup
├── harness/             # harness.py, harness.mjs (TS + JS), Harness.java, harness.hpp, harness.go, harness.rb
└── python.ts            # REMOVED with the host runner
apps/server/src/routes/coding.ts   # + POST /coding/setup, POST /coding/check
apps/server/scripts or scripts/coding-images.ts   # `npm run coding:images`
config/coding.yaml, config/coding-images.yaml, config/coding-images/{go,cpp}.Containerfile
content/questions/coding/**        # 7 problems migrated to `signature:` + `todo:`
apps/web/src/coding/               # language list from the problem, per-language lazy modes
apps/web/src/settings/CodeRunnerSection.tsx   # NEW
e2e/coding.spec.ts, e2e/settings.spec.ts, e2e/screenshots
```

**Structure Decision**: the existing web-application layout; the coding module grows inside
`apps/server/src/coding/` behind its `index.ts`.

## Design notes

- **Runner flow**: check runtime and image (cached; refreshed after setup or a start failure) →
  make a temp folder (0755) with the solution, the harness and any generated glue → `podman|docker
  run` with the flags of research R2, config on stdin → read the protocol: a `started` marker
  starts the program's time limit; a `compile` marker means a compile error (stderr becomes the
  load error); one line per test with the value as JSON → compare in the server → kill the
  container (`kill` + `rm -f` by name) on time, output or protocol limits → remove the folder.
- **Comparison** moves to the server (`codingCompare.ts`): harnesses only normalize to JSON and
  report `value`, `error`, `stdout`, `ms`. Display uses `displayValue` (D-358) for every language.
- **Legacy problems** (021 format) keep only their languages; the language list shows what the
  problem offers; a run in another language is refused with 400 `language_unavailable`.
- **Straggler cleanup**: run containers carry labels `interview-prep.run=1` and
  `interview-prep.owner=<pid>`; at start the service removes run containers whose owner process
  is gone. Each container also runs under an inner `timeout -s KILL` cap.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Harness files over 30-line functions (Java JSON reader, C++ JSON reader) | Java and C++ have no JSON in their standard libraries; each harness needs a small reader and writer | Adding a JSON library to the images means more downloads and pinned third-party code for a 100-line need |
| Two custom images (Go, C++) built from pinned bases instead of pulled | Go needs its standard library compiled into the image's build cache (3.2 s cold build otherwise); C++ needs a precompiled `bits/stdc++.h` (2.2 s otherwise) | Pulling stock images misses SC-002; a warm container per language shares state between runs |
| CPU limit only where the runtime supports it | Rootless Podman here delegates only the memory and pids controllers; `--cpus` fails without the cpu controller | Requiring cpu delegation means asking you to change systemd settings; the wall-clock limit already bounds CPU time |
