# Implementation Plan: Known gaps from the M10 and M11 gates

**Branch**: `038-known-gaps` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Three small fixes, each with its regression test first: the Go harness's names move out of the
solution's way (aliased imports, `ipharness_call`, a generated `nodes.go`, a renamed `main`); the
import's keyword matcher treats short last words as whole words and the built-in `grow` keyword
becomes person phrases; the live screen keeps a click on the Answer by choice already shown, and
the E2E helper waits on the live screen's own group.

## Technical Context

TypeScript (Node 22+, React 19), Vitest, Playwright (headless), Podman for the real-container
runner tests. No new dependency, no new file type, no AI. Architecture unchanged
(`docs/architecture.md`): the coding runner (033, 034), the importer (004, 032), the live screen
(006, 016, 026).

## Constitution Check

- I. Spec-first: this plan; decisions D-588 to D-592.
- II. TDD: each fix starts with a failing test (glue, real-container runner, categorize, seed
  taxonomy, LiveSessionScreen); targeted runs while working; `test:all` at the end.
- III. E2E headless: the screenshot run and E2E stay headless; the helper fix is in
  `e2e/support/live.ts`.
- IV. Files: the taxonomy stays YAML; its comment documents the rule.
- V. AI: untouched.

## Design

### Go (apps/server/src/coding)

- `harness/harness.go`: imports `ipharness_json "encoding/json"`, `ipharness_fmt "fmt"`, … ;
  calls `ipharness_call`; no node types.
- `glue.ts`: `goCall` imports `ipharness_json` and defines `ipharness_call`; `goSource` renames a
  top-level `func main(` to `func ipharness_main(` in place; new `goNodes(code)` returns `nodes.go`
  with the node types the solution does not declare.
- `languages.ts`: writes `nodes.go`, compiles it, lists it as glue (its compiler messages are not
  the person's).

### Import keywords (apps/server/src/questionImport/categorize.ts, content/taxonomy.yaml)

- `matcherOf(phrase)`: last word ≤ 4 letters → regex ` phrase(s|es|d|ed|er|ers|ing)?` followed by
  a space or the end; else the existing ` phrase` substring. Cached per phrase.
- `growth-mentoring` keywords: `grow` replaced by person phrases.

### Live answer box (apps/web)

- `ChoiceGroup`: optional `onReselect(value)` called on a click of the choice already shown as
  chosen.
- `LiveSessionScreen` `AnswerModeSwitch`: passes the same pick to `onChange` and `onReselect`.
- `e2e/support/live.ts` `answerByTyping`: the group filtered to the one holding the live screen's
  `live-answer-by` radios.

## Complexity Tracking

None.
