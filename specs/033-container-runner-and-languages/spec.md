# Feature Specification: Container runner and more languages

**Feature Branch**: `033-container-runner-and-languages`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap row 033 (M10, Content and coding): "Coding runs in a container (Docker or
Podman) instead of on the host: one pinned image per language, no network, CPU, memory, time and
output limits, read-only root, a throwaway work folder; Settings shows the container runtime's
status like the AI providers. Languages: Python, TypeScript, JavaScript (as its own language),
Java, C++, Go and a few other common ones, in the editor and the runner." Screens: `live-coding`,
`app-settings`.

Your feedback this feature answers (docs/decisions.md, source `M9 input`):

- D-425: "I want more coding languages like java and javascript, c++, and a few other common
  languages like go."
- D-429: "maybe we could run the code in a contianer for the coding problems? that would solve the
  issue of installations locally and different operating environments that might affect the code
  running." This replaces 021's best-effort host isolation (D-350).
- D-432: Podman 5.7 is installed and runs rootless. Docker 27 is installed too, but its daemon is
  not reachable for this user. Both are supported behind one interface; the app detects which works
  and prefers rootless Podman.

Wireframe notes covered: `live-coding` note 2 ("Editor with language choice", which said Python and
TypeScript in v1; this feature widens it) and note 3 ("Run tests executes the question's test
cases locally in a sandboxed subprocess with a timeout": the sandbox is now a container);
`app-settings` note 2 (the status of what the app depends on is stated, and failures are told,
never hidden).

## Clarifications

### Session 2026-12-31

- Q: When no container tool works, should code still run on the host with the 021 runner as a fallback? → A: No. Containers are required; the host runner is removed and a run without a working container tool returns the "not available" status with what to install and where to set up (Settings › Code runner). Your aim was to avoid local installs and environment differences, and a fallback would cover only Python and TypeScript while silently changing where code runs.
- Q: Which languages beyond the six named should be added? → A: Ruby only: about 80 MB image, no compile step, JSON in its standard library and a short harness. Rust (image near 1 GB, no JSON in the standard library), C# (SDK near 900 MB, slow cold compile) and Kotlin (compiler start of several seconds) are left out.
- Q: Should each run start a fresh container, or reuse a warm container per language? → A: A fresh container per run. Measured on this machine with rootless Podman: about 0.2 s for Python, 0.35 s for Go with a pre-built standard-library cache, 0.5 s for Java and 0.8 s for C++ with a precompiled header, all inside SC-002; a warm container would share state between runs for no visible gain.
- Q: In Java and C++, is the solution a method of a `Solution` class or a free function? → A: A public method of `class Solution`, as on LeetCode and in most interview tools (Java needs a class anyway); Python, TypeScript, JavaScript, Go and Ruby use a top-level function. The function name is the same in every language.
- Q: Where does Settings show the container status: as a row in the AI table or in its own section? → A: Its own "Code runner" section after Voices, with a status line in the same style as the AI providers' CLI lines, the language and image list, the setup button with progress and Check again. It is not an AI job, so it stays out of the AI table.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Solve a coding problem in the language I interview in (Priority: P1)

I start a coding round and pick Java (or C++, Go, JavaScript, TypeScript, Python, Ruby) from the
language list. The editor shows that language's starter code with the function I must write and
highlights the syntax. I write a solution, press Run tests and see each example pass or fail with
the actual value, my printed output and any error; Submit also runs the hidden tests. Nothing has
to be installed for the language on my computer.

**Why this priority**: More languages is your direct request (D-425) and the main user-visible
value of the feature.

**Independent Test**: With the language images set up, open a seed coding problem, choose each
language in turn, paste a correct solution, run the tests and see every example pass.

**Acceptance Scenarios**:

1. **Given** a coding round on any seed problem, **When** I open the language list, **Then** it
   offers Python, TypeScript, JavaScript, Java, C++, Go and Ruby, and choosing one shows that
   language's starter code with a matching function signature.
2. **Given** a correct solution in any offered language, **When** I press Run tests, **Then** every
   example passes and the results show input, expected and actual values written the same way in
   every language.
3. **Given** a solution that does not compile (Java, C++, Go) or load (the other languages),
   **When** I run it, **Then** the run reports a load error naming the file line and the compiler's
   or interpreter's message, and no test is shown as passed.
4. **Given** a solution that throws, loops forever, prints too much or uses too much memory,
   **When** I run it, **Then** the run reports the error per test, or stops with "took too long",
   "printed more than N KB" or "used more memory than allowed", as runs did before.
5. **Given** I switch language mid-round, **When** I come back to the earlier language, **Then** my
   code in it is still there (saved per language, as before).

---

### User Story 2 - My code runs isolated from my computer (Priority: P1)

Every run happens in a fresh container that is thrown away afterwards: it has no network, a
read-only system, a private scratch folder, a non-root user without extra privileges, and limits
on time, memory, processes and output. My computer's own Python, Node or compilers are never used.

**Why this priority**: Your feedback D-429 asks for exactly this, and it replaces the host runner
whose isolation was best effort (D-350).

**Independent Test**: Run code that tries to open a network connection, write outside its folder,
start many processes or loop forever, and see each attempt fail or stop, with nothing left
running afterwards.

**Acceptance Scenarios**:

1. **Given** code that connects to a server on my computer, **When** it runs, **Then** the
   connection fails and the server receives nothing.
2. **Given** code that writes to a system folder, **When** it runs, **Then** the write fails.
3. **Given** code in an infinite loop, **When** the time limit passes, **Then** the run stops with
   the time-out message and no container from that run is still running.
4. **Given** the app was stopped in the middle of a run, **When** it starts again, **Then** any
   container left over from its earlier runs is removed.

---

### User Story 3 - See and fix the code runner's status in Settings (Priority: P2)

Settings has a Code runner section that, like the AI providers' lines, says which container tool
is used and whether it works ("Podman 5.7.0, rootless: ready"), and lists each language with its
image: set up or not, and its size. If images are missing, one button sets them all up with a
progress bar; if no container tool works, the section says what to install, with a copyable
command, and a Check again button.

**Why this priority**: Without the setup step no code can run, so the status and the setup must
be easy to find and act on; it is second because it serves story 1.

**Independent Test**: With images missing, open Settings, press Set up languages, watch the
progress move through each image, and see every language turn ready.

**Acceptance Scenarios**:

1. **Given** rootless Podman works, **When** I open Settings, **Then** the Code runner section
   names Podman with its version, says it is rootless and ready, and lists every language with its
   image status.
2. **Given** some images are not set up, **When** I press "Set up languages (about N GB)", **Then**
   a progress bar shows images done of the total with the image in progress, and at the end every
   language is ready; a failure names the image and the error and leaves the button to retry.
3. **Given** neither Podman nor Docker works, **When** I open Settings, **Then** the section says
   no container tool was found, how to install Podman (recommended) or make Docker usable, and
   offers Check again.
4. **Given** a language's image is missing, **When** I pick that language in a coding round,
   **Then** the round says it is not set up yet and points to Settings › Code runner; Run tests
   returns the same message instead of failing silently.

---

### User Story 4 - Problem authors write one signature for every language (Priority: P3)

A coding question gives its function once in a language-neutral form, for example
`minRooms(meetings: int[][]) -> int`, plus a one-line comment for the starter. The app derives
each language's signature and starter code from it. An author may still write a starter by hand
for any language. Existing problem files stay valid.

**Why this priority**: Feature 034 adds many problems with starters for every language; a single
signature keeps that authoring cheap and consistent.

**Independent Test**: Add a problem with only the neutral signature and see correct starters and
signatures for every language; load a problem file in the 021 format and see it still work for
the languages it lists.

**Acceptance Scenarios**:

1. **Given** a problem with a neutral signature, **When** it loads, **Then** every language has a
   signature and starter that compile or load and return the type's default value.
2. **Given** a problem file in the old format (Python and TypeScript blocks, no neutral
   signature), **When** it loads, **Then** it is valid and offers only the languages it has.
3. **Given** a signature with an unknown type, **When** the file loads, **Then** the error names
   the file, the field and the allowed types.

### Edge Cases

- The container tool exists but cannot run containers (Docker installed, daemon unreachable or
  permission denied): it counts as not working; the other tool is tried; the status says why.
- Both Podman and Docker work: Podman is used (rootless preferred).
- The CPU limit cannot be applied (rootless Podman without CPU control delegated): runs still go
  ahead with the other limits, and Settings says CPU is limited by time only.
- An image is set up while a round is open: the next run uses it without restarting the app.
- Setup is pressed twice, or while another setup runs: one setup runs; the second press shows the
  same progress.
- Two runs at once (two tabs, or tests in parallel) never share a work folder or container.
- Program output contains text that looks like the harness's result lines: it is never taken for
  a result (each run uses a secret marker, as in 021).
- A Go solution returns a nil slice or map: it reads as an empty list or map, not null.
- Compiler output is very long: the message is cut to a readable length.
- Old sessions recorded in Python or TypeScript still open in History.

## Requirements *(mandatory)*

### Functional Requirements

**Languages and problems**

- **FR-001**: The coding round MUST offer Python, TypeScript, JavaScript, Java, C++, Go and Ruby.
  JavaScript runs as JavaScript, not as TypeScript.
- **FR-002**: A coding problem MUST be able to declare its function once with a language-neutral
  signature: a name, named parameters and a return type, using the types `int`, `long`, `double`,
  `bool`, `string`, lists `T[]` (nested to any depth) and string-keyed maps `map<string, T>`.
- **FR-003**: From a neutral signature the app MUST derive, for every language, the signature
  shown to the person and starter code that loads and runs (returning the type's default value)
  with the author's one-line comment; an author MAY give any language's starter by hand instead.
  Java and C++ solutions are a public method of `class Solution`; the other languages use a
  top-level function; the function name is the same in every language.
- **FR-004**: Problem files in the 021 format MUST stay valid and offer only the languages they
  define; the seven seed problems MUST be migrated to neutral signatures.
- **FR-005**: Test arguments and expected values stay written once, in the shared value format
  (D-358), and MUST compare and display the same in every language (numbers with a small float
  tolerance, `unordered` comparison where the problem asks for it).
- **FR-006**: The editor MUST highlight each offered language and still load only when a coding
  screen needs it; each language's highlighting loads on first use.
- **FR-007**: Each language's code MUST be saved per session in its own file, as Python and
  TypeScript are today.

**Running in containers**

- **FR-008**: Every Run and Submit MUST execute in a new container from the language's pinned
  image, and never on the host. The 021 host runner is removed; there is no host fallback.
- **FR-009**: Each run container MUST have no network, a read-only root file system, a private
  writable scratch area of limited size, the person's code mounted read-only in a work folder that
  is deleted after the run, a non-root user, no added capabilities, no privilege escalation, and
  limits on memory, number of processes, wall-clock time and output; a CPU limit MUST be applied
  where the container tool supports it.
- **FR-010**: The time limit MUST count the program's run, not image start or compilation;
  compilation MUST have its own limit. On any limit the container MUST be stopped and removed.
- **FR-011**: Containers left over from an earlier app run MUST be removed at start, without
  touching containers of runs in progress in other app processes.
- **FR-012**: The app MUST support Podman and Docker behind one interface, detect which one can
  run containers, and prefer Podman; a setting MAY force one.
- **FR-013**: Images MUST be pinned by digest in a configuration file (or built from a pinned base
  with a recipe in the repo) and MUST be pulled or built only by an explicit setup step: a
  command-line script and a Settings button. A run or a test MUST never pull or build an image.
- **FR-014**: When no container tool works or a language's image is missing, a run MUST return
  the "not available" status with a message that says what to do, and the language list MUST mark
  the language as not set up.

**Settings**

- **FR-015**: Settings MUST show a Code runner section with the container tool's name, version,
  rootless or not, and whether it is ready, or why not with what to install.
- **FR-016**: The section MUST list each language with its image's state (ready, not set up,
  setting up, failed) and approximate size, and offer one setup action for every missing image,
  with progress (images done of the total and the image in progress) and a clear result.
- **FR-017**: The section MUST offer Check again, which re-detects the container tool and images.

**Quality**

- **FR-018**: Every seed coding problem MUST pass all its examples and hidden tests with a
  reference solution in every offered language, and every derived starter MUST load.
- **FR-019**: Tests that start real containers MUST fail, never skip, with a message naming the
  missing tool or image and the setup command; their number stays small and they run in parallel.

### Key Entities

- **Neutral signature**: function name, ordered named parameters with types, return type; the
  source of every language's signature and starter.
- **Language**: id, display name, solution file name, the image it runs in, how it is compiled
  (if at all) and run.
- **Language image**: id, pinned reference or build recipe, approximate size, state on this
  machine.
- **Container runtime status**: which tool (Podman, Docker or none), version, rootless, CPU limit
  supported, ready or the reason it is not.
- **Image setup**: running or not, images done of the total, the current image, the last error.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person can solve and run any seed coding problem in 7 languages without installing
  a language toolchain on their computer.
- **SC-002**: A run of a correct solution to a seed problem shows its results within 2 seconds for
  every language on the developer machine once the images are set up (compiled languages
  included).
- **SC-003**: Code that tries the network, writes outside its scratch area, or loops forever is
  stopped or refused in 100% of the runner tests, and no run container outlives its run.
- **SC-004**: From a machine with Podman and no images, a person sets up every language from
  Settings with one press and sees progress until done.
- **SC-005**: Adding a new coding problem needs one signature line for all 7 languages.
- **SC-006**: The full test suite stays green with zero skipped tests in under 300 seconds,
  including the real-container tests.

## Assumptions

- The person has Podman or Docker; the app does not install either. On this machine rootless
  Podman 5.7 works (D-432).
- Images are downloaded once (roughly 1.3 GB in all) over the network during setup; runs need no
  network.
- Ruby is the one extra language added beyond the six named: it has a small image, no compile
  step and a short harness. Rust, C#, Kotlin and others are left out for image size, compile time
  or harness effort (recorded in the decision log).
- Linked lists, trees and other structured types are not needed by the seed problems and are left
  for later (034 may add them).
- The 021 round behaviour (phases, hints, nudges, grading, history) is unchanged except that it
  works with every language.
- The redesigned coding screen and the solo practice mode are features 035 and 036, not this one.
