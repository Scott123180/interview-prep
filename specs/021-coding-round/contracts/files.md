# Files: coding sessions (021)

## Question files: optional `coding:` block

```yaml
---
id: coding-merge-meetings
title: Merge overlapping meetings
category: coding
subcategory: intervals
difficulty: medium
coding:
  function: merge_meetings
  languages:
    python:
      signature: "def merge_meetings(meetings: list[list[int]]) -> list[list[int]]"
      starter: |
        def merge_meetings(meetings):
            # Return the busy blocks, sorted by start.
            pass
    typescript:
      signature: "function merge_meetings(meetings: number[][]): number[][]"
      starter: |
        export function merge_meetings(meetings: number[][]): number[][] {
          return [];
        }
  examples:
    - { args: [[[540, 600], [570, 630], [700, 720]]], expected: [[540, 630], [700, 720]] }
  hidden:
    - { name: empty, args: [[]], expected: [] }
  constraints: ["0 ≤ n ≤ 10⁴", "start < end"]
  hints:
    - What happens if the meetings are sorted by start time?
    - Sort by start, then walk once, extending the last block while meetings overlap.
    - "sort; for each m: if out and m.start <= out[-1].end: out[-1].end = max(...) else append"
  complexity: { time: "O(n log n)", space: "O(n)" }
---
```

The TypeScript function must be exported. Python defines it at module level.

## `sessions/<id>/session.md` (006 format, new optional key)

```yaml
coding:
  language: python
  phase: test
  timeline: [{ phase: clarify, at_ms: 0 }, { phase: code, at_ms: 410000 }]
  hints: [{ rung: 1, at_ms: 300000, text: "What happens if…", source: prepared }]
  nudges: [520000]
  runs: 3
  last_run: { mode: run, language: python, status: completed, passed: 2, total: 2, duration_ms: 61, at_ms: 900000, output: "", message: null, auto: false, tests: [ … ] }
  final: { mode: submit, …, hidden_passed: 4, hidden_total: 5 }
```

## `sessions/<id>/solution.py`, `solution.ts`

The code as typed, one file per language used.

## `sessions/<id>/feedback.md` (007, new optional key `coding`)

Body gains "## Tests", "## Code comments" (line: comment), "## Complexity", "## Hints used".

## `config/coding.yaml`

```yaml
silence_nudge_seconds: 60
timeout_seconds: 5
memory_mb: 256
output_kb: 64
```

## Prompts

| File | Variables | Use |
|------|-----------|-----|
| `interviewer/coding.md` | persona_name, persona_description, pushback, level_name, level_summary, phases, role_context | system prompt (`interviewer/coding`) |
| `interviewer/coding-open.md` | problem, phase_name, phase_budget | first message |
| `interviewer/coding-answer.md` | answer, phase, board, instruction | after each answer |
| `interviewer/coding-phase.md` | phase_name, phase_used, phase_budget, time_left, skipped | `phase` |
| `interviewer/coding-code.md` | language, code | part of `board` when changed |
| `interviewer/coding-results.md` | results | part of `board` when changed |
| `interviewer/coding-nudged.md` | lines | part of `board` after nudges |
| `interviewer/coding-step.md`, `coding-step-over.md`, `coding-step-wrap-up.md` | next_phase / phase_name | instruction |
| `interviewer/coding-nudges.md` | — (one nudge per `- ` line) | templates |
| `coach/coding-hint.md` | problem, code, results, prepared, rung | tailored hint request |
| `grader/coding.md` | problem, language, code, results, hints, nudges, phases | grader `coding` variable |

Markers: `[[FOLLOW_UP]]`, `[[NEXT_PHASE]]`, `[[END]]`.
