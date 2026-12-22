# Files: system design sessions (020)

## `sessions/<id>/session.md` (006 format, new optional key)

```yaml
---
id: 2026-12-22-system-design-staff-engineer
type: system-design
length: { minutes: 45 }
questions: [design-url-shortener]
# … 006 keys …
design:
  phase: high-level
  timeline:
    - { phase: requirements, at_ms: 0 }
    - { phase: estimates, at_ms: 302000 }
    - { phase: high-level, at_ms: 610000 }
  diagram: |-
    Components: Client; Load balancer; Redirect service; Cache; KV store
    Connections: Client → Load balancer; Load balancer → Redirect service; Redirect service → Cache; Cache ⇢ KV store (on miss)
    Notes on canvas: "p99 < 50 ms"
  snapshots:
    - { answer: 2, diagram: "Components: Client; API server\nConnections: Client → API server" }
---
# System design mock interview

## Question 1 · Design a URL shortener

**Interviewer:** …

**You:** …

**Interviewer (follow-up):** …
```

Files without `design` read as before. Every interviewer turn after the opening is a follow-up of
question 1.

## `sessions/<id>/diagram.excalidraw`

Excalidraw's JSON scene (opens in excalidraw.com):

```json
{ "type": "excalidraw", "version": 2, "source": "interview-prep", "elements": [ … ], "appState": { "viewBackgroundColor": "#ffffff" }, "files": {} }
```

Written atomically on every save. Read with the scene schema; a problem is reported as
`diagram.excalidraw: <field>: <message>` and the drawing is not shown (the text form in `session.md`
still is).

## `sessions/<id>/notes.md`

Plain Markdown as typed, no front matter, at most 100,000 characters. Sent to the interviewer and
the grader.

## `sessions/<id>/feedback.md` (007 format, new optional key)

```yaml
design:
  phases:
    - { id: requirements, name: Requirements, budget: 300, used: 302, reached: true, comment: Clear functional list; ask about read/write ratio. }
    - { id: api, name: API, budget: 300, used: 0, reached: false, comment: "" }
  comments:
    - No cache in front of the KV store.
```

The generated body adds "## Phase review" (a table) and "## Diagram comments".

## `content/rubrics/system-design.yaml`

007 rubric format, `categories: [system-design]`, seven dimensions, expectations for every level.

## Prompts

| File | Variables | Sent as |
|------|-----------|---------|
| `interviewer/system-design.md` | persona_name, persona_description, pushback, level_name, level_summary, phases, role_context | system prompt (`promptId: interviewer/system-design`) |
| `interviewer/design-open.md` | question, phase_name, phase_budget | first message |
| `interviewer/design-answer.md` | answer, phase, board, instruction | message after each answer |
| `interviewer/design-phase.md` | phase_name, phase_used, phase_budget, time_left, skipped | `phase` |
| `interviewer/design-diagram.md` | diagram | part of `board` when changed |
| `interviewer/design-notes.md` | notes | part of `board` when changed |
| `interviewer/design-step.md` | next_phase | `instruction` |
| `interviewer/design-step-over.md` | phase_name, next_phase | `instruction` |
| `interviewer/design-step-wrap-up.md` | — | `instruction` |
| `interviewer/step-close.md` (006) | reason | `instruction` when time is up |
| `grader/design.md` | phases, diagram, notes | the grader request's `design` variable |

Markers: `[[FOLLOW_UP]]`, `[[NEXT_PHASE]]`, `[[END]]`.
