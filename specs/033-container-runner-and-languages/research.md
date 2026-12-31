# Research: Container runner and more languages

## R1. Container tool detection

- **Decision**: try Podman first, then Docker (config `runtime: auto`; `podman` or `docker` forces
  one). A tool works when `<tool> info --format json` exits 0 within 5 s. From Podman's info:
  `version.Version`, `host.security.rootless`, `host.cgroupControllers` (CPU limit only when it
  contains `cpu`). From Docker's: `ServerVersion`, `SecurityOptions` containing `name=rootless`,
  and CPU limits assumed supported. A failed probe keeps the tool's first stderr line (for Docker
  here: permission denied on `/var/run/docker.sock`) for the status message.
- **Rationale**: D-432: rootless Podman works on this machine; Docker's daemon is unreachable for
  this user. `info` proves the tool can talk to its engine, not only that the binary exists.
- **Alternatives**: `version` only (passes for Docker's client even when the daemon is down);
  a socket API client (a dependency, and Podman's socket is not on by default).

## R2. Run container flags

```
<tool> run --rm -i --name interview-prep-run-<nonce>
  --label interview-prep.run=1 --label interview-prep.owner=<server pid>
  --network=none --read-only --tmpfs /tmp:rw,exec,nosuid,nodev,size=<scratch_mb>m
  --user 65534:65534 --cap-drop=ALL --security-opt=no-new-privileges
  --memory=<2 × memory_mb>m --memory-swap=<same> --pids-limit=<processes>
  [--cpus=<cpus> when supported]
  -v <run folder>:/src:ro -w /src -e HOME=/tmp -e NONCE=<nonce> [language env]
  <image> timeout -s KILL <compile + run + 5 s> sh -c '<compile> && echo start-marker && exec <run>'
```

- **Decision**: as above. The code folder is a host temp folder (mode 0755, files 0644) mounted
  read-only; compiled output and caches go to the `/tmp` tmpfs (exec needed for C++ and Go
  binaries). Container memory is twice `memory_mb` (the program's own heap limit, as in 021, plus
  the JVM, compiler or interpreter); swap is off. Processes 128 (the JVM and Go runtime use about
  30 threads). The time limit is measured by the server from the `started` marker; compile has its
  own limit (`compile_timeout_seconds`, 20 s); on any limit the server runs `<tool> kill` and
  `<tool> rm -f` on the container name and kills the client. The inner `timeout -s KILL` is a
  backstop if the server dies.
- **Rationale**: every limit of the roadmap row; numeric uid so it works on images without a
  `nobody` entry; read-only mount so the code cannot change its own files.
- **Alternatives**: piping a tar to stdin (no mount, but config also needs stdin); `--userns=keep-id`
  with a writable mount (Podman only); `--log-driver=none` (no measurable gain here).

## R3. Images and latency

| Image | Languages | Source | Size here | Fresh run (hello) |
|-------|-----------|--------|-----------|-------------------|
| python | Python | `python:3.13-alpine` by digest | 48 MB | 0.17 s |
| node | TypeScript, JavaScript | `node:24-alpine` by digest | 175 MB | ~0.3 s |
| java | Java | `eclipse-temurin:25-jdk-alpine` by digest | 311 MB | 0.50 s (javac + java) |
| go | Go | built: `golang:1.25-alpine` by digest + warmed build cache | 263 MB | 0.35 s (cold cache: 3.2 s) |
| cpp | C++ | built: `alpine:3.22` by digest + `g++` + precompiled `bits/stdc++.h` | 388 MB | 0.8 s (without PCH: 2.2 s) |
| ruby | Ruby | `ruby:3.4-alpine` by digest | 80 MB | ~0.3 s |

- **Decision**: Alpine variants, pinned by manifest-list digest in `config/coding-images.yaml`;
  two built images whose Containerfiles start `FROM <name>@sha256:…`, tagged
  `localhost/interview-prep-<id>:<first 12 hex of the Containerfile's sha256>` so a changed recipe
  reads as "not set up". About 1.27 GB in all. Go's build cache is read-only at run time and still
  hits (Go ignores failed cache writes; measured). C++ compiles with exactly the PCH's flags
  (`-std=c++20 -O1`).
- **Rationale**: smallest official images; digests make results the same on every machine (D-429).
- **Alternatives**: Debian `-slim` (2-3× larger); official `gcc` image (1.4 GB); a warm container
  per language (shares state; not needed at these latencies).

## R4. Neutral signature and types

- **Decision**: `signature: "name(p1: T1, p2: T2) -> R"` in the `coding:` block, with
  `todo: "<one line>"` for the starters' comment and optional `starters: { <language>: code }`.
  Types: `int`, `long`, `double`, `bool`, `string`, `T[]`, `map<string, T>`. Per language:

  | Neutral | Python | TS / JS doc | Java | C++ | Go | Ruby doc |
  |---------|--------|-------------|------|-----|----|----------|
  | int | int | number | int | int | int | Integer |
  | long | int | number | long | long long | int64 | Integer |
  | double | float | number | double | double | float64 | Float |
  | bool | bool | boolean | boolean | bool | bool | Boolean |
  | string | str | string | String | string | string | String |
  | T[] | list[T] | T[] | T[] (array) | vector<T> | []T | Array<T> |
  | map<string, T> | dict[str, T] | Record<string, T> | Map<String, boxed T> | unordered_map<string, T> | map[string]T | Hash{String => T} |

  C++ takes lists, maps and strings by reference (LeetCode style). Parameter names must be
  identifiers that are not reserved in any language. Each test's args are checked against the
  types at load time (count and shape), with errors naming `examples.N.args.M`.
- **Rationale**: one line per problem for seven languages (SC-005); covers every seed problem.
  Linked lists and trees are left for 034 if it needs them.
- **Alternatives**: a `params:` list of objects (verbose); hand-written starters per language
  (seven blocks per problem for 034).

## R5. Harnesses and protocol

- **Decision**: one harness per language, copied into the run folder: `harness.py`, `harness.mjs`
  (TypeScript `solution.ts`, JavaScript `solution.js`), `Harness.java` + generated `Call.java`,
  `harness.hpp` + generated `main.cpp`, `harness.go` + generated `call.go`, `harness.rb`. Each
  reads `{ nonce, fn, tests: [args…] }` from stdin and prints `@@<nonce> {"i", "value", "error",
  "stdout", "ms"}` per test, or `{"load": message}`; the shell script prints
  `@@<nonce> {"started":true}` before the program and `@@<nonce> {"compile":false}` after a
  compile error. Printed output is captured per test at the language level (Python, Node, Ruby,
  Java) or the file-descriptor level (C++ and Go redirect fd 1 to a scratch file per test).
  Values are normalized to JSON (sets sorted, Go nil slices and maps as empty).
  Host-only guards (Python audit hook, Node `--permission`) are dropped: the container is the
  boundary. Python keeps `RLIMIT_AS` and Node `--max-old-space-size` so memory errors stay per
  test; Java gets `-Xmx`, Go `GOMEMLIMIT`.
- **Comparison** in the server (`codingCompare.ts`): 021's rules (float tolerance 1e-9 relative,
  booleans never equal numbers, `unordered` sorts lists by key-sorted JSON).
- **Go source**: `package main` and a `//line solution.go:1` directive are prepended, so the
  person writes only functions (and imports) and line numbers match the editor.
- **C++**: `main.cpp` includes `<bits/stdc++.h>` first (PCH), `using namespace std;`, then
  `harness.hpp` and `solution.cpp`, then the generated call.
- **Rationale**: one protocol, one comparison; typed languages get their glue from the signature.

## R6. Setup

- **Decision**: the coding service runs setup for missing images one at a time (pull by digest, or
  build with the Containerfile), with state `{ running, done, total, current, error }` polled by
  Settings once a second; a second start while running returns the running state. The CLI script
  `npm run coding:images` calls the same function and prints each step. Runs and tests never pull:
  `run` uses `--pull=never`.
- **Rationale**: FR-013; the progress unit is an image because pull progress output differs
  between Podman and Docker and is not stable to parse.

## R7. Editor

- **Decision**: CodeMirror modes per language load on first use through dynamic imports inside the
  lazy editor chunk: Python, JavaScript/TypeScript, Java, C++ and Go from `@codemirror/lang-*`,
  Ruby from `@codemirror/legacy-modes` through `StreamLanguage`. Bundle impact is measured with
  `vite build` and recorded.

## R8. Tests

- **Decision**: unit tests for detection parsing, command construction, signature parsing and
  rendering, glue generation, comparison, config and image catalog. Real containers: `runner.test.ts`
  (about 15 concurrent runs covering limits and errors in Python, Node, Java, C++ and Go) and
  `seedProblems.test.ts` (reference solution in every language for every seed problem, starters
  for one problem per language). A shared setup asserts the tool and images and fails with
  "Run `npm run coding:images`". The coding E2E journey runs Python and Go for real.
