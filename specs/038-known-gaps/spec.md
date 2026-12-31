# Feature Specification: Known gaps from the M10 and M11 gates

**Feature Branch**: `038-known-gaps`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap row 038 (M12): "The known gaps from the M10 and M11 gates: a Go solution whose
top-level name matches one of the harness's imports fails to compile; the import keywords `exec`
and `grow` put some imported prompts in the wrong category; find and fix the one-off
`live-answer-note` screenshot failure (the answer box kept detaching)". Screens: `live-coding`
(the Go runner behind it), `import` (the category guess), `live-behavioral` (the answer box).

## Why: the user's words

- M10 review, "Known gaps": "Go: a top-level name that matches one of the harness's imports fails
  to compile." "Import keywords: `exec` and `grow` still put some imported prompts in the wrong
  category." (D-516 named the cases: "execution engine" and "growth platform".)
- M11 review, "Blocked or deferred": "the screenshot `live-answer-note` failed once in 6 runs (the
  answer box kept detaching)."
- D-577: M12 takes these three gaps; SELinux mounts stay deferred.

## Clarifications

### Session 2026-12-31

Autonomous mode: each answer is the recommended option, chosen from the wireframes, the roadmap,
the architecture and the constitution, and logged in `docs/decisions.md` (D-588 to D-591; D-592 for the review).

- Q: How does the Go harness avoid clashing with the solution's names? → A: Every import of the
  generated and built-in Go files is aliased with the `ipharness_` prefix the harness already uses
  for its own names, the call function becomes `ipharness_call`, ListNode and TreeNode move to a
  generated `nodes.go` that declares only the ones the solution does not, and a top-level
  `func main` of the solution is renamed in place (same line). A separate package was rejected:
  the harness could not call the solution's unexported functions.
- Q: Word boundaries for every keyword, or only some? → A: A keyword whose last word has four
  letters or fewer matches only that whole word or the word with a plain ending (s, es, d, ed, er,
  ers, ing); longer ones still match the start of a word, as the taxonomy comment promises
  ("underperform" matches "underperforming"). Short words are where the start of a word is
  ambiguous (`exec`/execution, `grow`/growth, `pip`/pipeline, `led`/ledger, `big o`/big
  organization); the stems (`estimat`, `promot`) are all longer.
- Q: What replaces `grow`? → A: Phrases with a person in them (`grow engineer`, `grow people`,
  `grow your`, `grow a`, `people grow`, `team grow`…), because a whole-word `grow` still files
  "How would you grow the system to 10x traffic?" under mentoring. `exec` stays, now whole-word.
- Q: Is the screenshot failure an app bug or a test bug? → A: Both, one root cause. The shared
  helper waited on "the" Answer by group right after Start interview, which could still be the
  setup form's; the live screen then showed Typing as chosen (its fallback while speech to text
  is checked), so the helper's check of Typing did nothing, and when the check ended the screen
  switched to Push to talk and the answer box went away. A person who clicks Typing during that
  check loses it the same way, so the app keeps that click as a choice, and the helper waits on
  the live screen's own group.

## User Scenarios & Testing

### User Story 1 - Any Go solution compiles (Priority: P1)

A person solving a coding problem in Go declares a helper named `json`, `fmt`, `os`, `call`,
`main`, or their own `ListNode`, and runs the tests.

**Acceptance Scenarios**:

1. **Given** a Go solution with top-level names `json`, `io`, `regexp`, `debug`, `time`, `fmt`,
   `os`, `reflect`, `call`, `main` and its own `ListNode`, **When** it runs, **Then** it compiles
   and the tests pass.
2. **Given** a panic or a compile error, **When** it runs, **Then** messages still name the line in
   `solution.go`.
3. **Given** the 145 coding problems, **When** `npm run coding:verify -- --languages go` runs,
   **Then** every starter still runs.

### User Story 2 - Imported prompts land in the right category (Priority: P2)

A person imports questions that name no category; the importer guesses from the taxonomy's
keywords.

**Acceptance Scenarios**:

1. **Given** "Design a distributed task execution engine." or "Design a growth platform for
   experiments.", **Then** the guess is system design.
2. **Given** "How would you grow the system to 10x traffic?", "Grow capital with at most k
   projects.", "Where would you need to grow in this role?", **Then** the guess is neither
   stakeholders nor growth & mentoring.
3. **Given** "How do you deliver bad news to an exec?", "How do you keep the execs informed?",
   **Then** the guess is people management / stakeholders; **given** "How do you grow engineers on
   your team?", "How do you help the people on your team grow?", **then** people management /
   growth & mentoring.
4. The existing guesses (032 seed tests, the import E2E fixtures) are unchanged.

### User Story 3 - The typed answer box stays (Priority: P2)

A person on the live behavioral screen picks Typing while speech to text is still being checked.

**Acceptance Scenarios**:

1. **Given** a session set up for Push to talk and speech to text still being checked, **When**
   the person clicks Typing (already shown as chosen) and the check then reports ready, **Then**
   the typed box stays and Typing stays chosen.
2. **Given** `npm run screenshots` on a cold Vite cache, **When** it runs ten times, **Then**
   `live-answer-note` passes every time.

## Requirements

- **FR-001**: The Go harness and generated Go files MUST import packages only under
  `ipharness_`-prefixed names and declare only `ipharness_`-prefixed top-level names, besides the
  program's `main`.
- **FR-002**: ListNode and TreeNode MUST be declared by the run only when the solution does not
  declare them (alone or in a `type (...)` group).
- **FR-003**: A top-level `func main` in the solution MUST be renamed without changing its line.
- **FR-004**: A taxonomy keyword whose last word has four letters or fewer MUST match only as that
  whole word or with the endings s, es, d, ed, er, ers, ing; longer keywords keep matching the
  start of a word. The taxonomy comment MUST say so.
- **FR-005**: The built-in `growth-mentoring` keywords MUST replace `grow` with phrases about
  growing people.
- **FR-006**: On the live screen, clicking the Answer by choice already shown as chosen MUST make
  it the chosen mode.
- **FR-007**: The E2E helper `answerByTyping` MUST act on the live screen's Answer by group only.

## Out of scope

- SELinux mount options (D-577). Java and C++ name clashes (their harnesses live in their own
  class or namespace). A Go solution that redeclares Go's built-in names (`len`, `append`, `any`)
  that the harness itself uses.

## Success Criteria

- **SC-001**: The real-container Go test with clashing names passes; `coding:verify` Go 145/145.
- **SC-002**: The keyword guess over the 436 built-in questions gets at least as many categories
  right as before (244, now 247).
- **SC-003**: Ten cold `npm run screenshots` runs pass `live-answer-note`; `npm run test:all` green
  under 300 s with no skips.
