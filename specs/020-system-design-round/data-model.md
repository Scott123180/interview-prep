# Data model: System design round (020)

Schemas are zod in `packages/shared/src/design.ts` unless noted. File keys are snake_case (D-031),
API keys camelCase.

## DesignPhase (constant `DESIGN_PHASES`)

| id | name | base minutes |
|----|------|--------------|
| requirements | Requirements | 5 |
| estimates | Estimates | 5 |
| api | API | 5 |
| data-model | Data model | 5 |
| high-level | High-level design | 10 |
| deep-dive | Deep dive | 10 |
| wrap-up | Wrap-up | 5 |

`DESIGN_TYPE = 'system-design'`. `phaseBudgetsMs(length)`: minutes length → `round(base × minutes / 45 × 60) × 1000`;
question-count length → `base × 60 000`.

## PhaseTimelineEntry

| Field (file / API) | Type | Rules |
|-------|------|-------|
| phase | DesignPhaseId | |
| at_ms / atMs | int ≥ 0 | elapsed session time (pauses excluded) when it became current; non-decreasing |

## DesignFrontMatter (`session.md` key `design`, optional)

| Key | Type | Rules |
|-----|------|-------|
| phase | DesignPhaseId | current phase; equals the last timeline entry's phase |
| timeline | PhaseTimelineEntry[] | min 1; starts with `requirements` at 0 |
| diagram | string | latest diagram text, default `''` |
| snapshots | `{ answer: int ≥ 1, diagram: string }[]` | default `[]`; one per answer whose diagram text changed since the previous snapshot |

## DesignPhaseView (API)

`{ id, name, budgetMs, usedMs, state: 'current' | 'done' | 'skipped' | 'upcoming' }`

## DesignView (`SessionView.design`, present only for system design sessions)

| Field | Type | Notes |
|-------|------|-------|
| phase | DesignPhaseId | current |
| phases | DesignPhaseView[7] | in order |
| suggested | DesignPhaseId or null | the interviewer's suggested next phase; null when read from a file |
| diagram | string | latest diagram text |
| notes | string | `notes.md` |

## Live design state (server memory, `practice/design.ts`)

phase index, timeline, suggested, notes, diagram text, snapshots, `sent.diagram` and `sent.notes`
hashes (16 hex of SHA-256), last snapshotted text. Transitions:

```text
create ─▶ phase=requirements, timeline=[requirements@0]
setPhase(p) (p ≠ current) ─▶ timeline += p@elapsed, suggested=null
reply with [[NEXT_PHASE]] and current ≠ wrap-up ─▶ suggested = next phase
answer recorded ─▶ suggested=null; snapshot if diagram text changed
message built ─▶ board parts whose hash changed are included; sent hashes updated when the turn starts
save(scene?, notes?) ─▶ diagram text re-serialized / notes replaced (refused once ended)
```

## Scene (`diagram.excalidraw` and the save request)

| Field | Type | Rules |
|-------|------|-------|
| type | `'excalidraw'` | file only |
| version | int | file only (2) |
| source | string | file only (`interview-prep`) |
| elements | SceneElement[] | ≤ 5,000; each an object with string `id` and `type` (other keys kept as they are) |
| appState | object | file only, `{ viewBackgroundColor }` |
| files | object | file only, always `{}` (no images) |

Saving drops elements with `isDeleted: true` and every `image` element's file data.

## Requests

- `DesignSaveRequest`: `{ scene?: { elements: SceneElement[] }, notes?: string (≤ 100 000) }`, at
  least one key. Response `DesignSaved`: `{ savedAt, diagram }`.
- `PhaseRequest`: `{ phase: DesignPhaseId }` → `SessionView`.
- `DiagramView` (GET): `{ scene: { elements } | null, issue: string | null }`.

## Grading (`packages/shared/src/feedback.ts`)

- `GradeSchema` gains optional `phases: { id: string, comment: string }[]` and
  `diagramComments: string[]`, uncapped so a few extra items never fail a grade; the report keeps
  known phases and at most six comments (D-342).
- Report/front matter gains optional `design`:
  `{ phases: { id, name, budget: int s, used: int s, reached: boolean, comment: string }[7], comments: string[] (≤ 6, each ≤ 300 chars) }`.

## Rubric `content/rubrics/system-design.yaml`

Categories `[system-design]`, no `tracks` (both), dimensions `requirements`, `estimation`,
`api-data-model`, `architecture`, `deep-dive`, `scalability`, `communication`, each with
expectations for all eight levels (em, senior_em, director, sr_director, senior, staff,
senior_staff, principal) and signals.
