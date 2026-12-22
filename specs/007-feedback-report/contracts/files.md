# Files: rubrics, grader prompts, feedback report (007)

## Built-in: `content/rubrics/<id>.yaml` (002 rubric format, extended)

```yaml
name: Behavioral (engineering managers)
description: Behavioral rounds for EM candidates.
categories: [behavioral]
tracks: [em]                 # new, optional: em, ic; missing = both
dimensions:
  - id: structure
    name: Structure (STAR)
    description: Situation, task, action and result, in order and in proportion.
    expectations:            # level id -> what meets the bar at that level
      em: ...
      senior_em: ...
    signals:                 # new, optional: what a strong answer visibly does
      - States the result before running out of time
```

Seeded: `behavioral-em`, `behavioral-ic`, `people-management` (tracks em),
`leadership-strategy` (people-management, both tracks), `general` (open-ended, system-design,
coding; both tracks). Seeded strategy and org-design questions set `rubric: leadership-strategy`.

## Prompts: `prompts/grader/*.md` (005 prompt format, `job: grader`)

| File | Variables | Sent as |
|------|-----------|---------|
| `system.md` | — | system prompt (`promptId: grader/system`) |
| `session.md` | type_name, level_name, level_summary, persona_name, rubric, questions | the request |

## Library: `sessions/<id>/feedback.md`

```markdown
---
session: 2026-12-21-behavioral-hiring-manager
graded: 2026-12-21T10:02:00.000Z
level: { id: senior_em, name: Senior EM }
rubric: { id: behavioral-em, name: Behavioral (engineering managers) }
ai: { provider: claude, model: claude-opus-5-5, effort: high }
signal: lean-hire
summary: Clear stories and good ownership. Answers end before the outcome.
dimensions:
  - id: structure
    name: Structure (STAR)
    score: 4
    comment: Situation and actions are clear; the result comes late.
    evidence: ["I set up weekly one-on-ones"]
questions:
  - number: 1
    id: people-underperformer
    title: Managing an underperformer
    score: 2
    comment: '"A lot better" hides your result.'
    strengths: [Owned the problem]
    gaps: [No measurable result]
    highlights:
      - { quote: "we agreed on a 30-day plan with three goals", kind: strong, note: "" }
      - { quote: "things got a lot better after that", kind: vague, note: Say what changed. }
    outline:
      - { label: Situation, text: "6-person team, 12 missed pages in a month" }
      - { label: Result, text: "[add: missed pages after 60 days]" }
next_steps:
  - Drill 3 questions and close every story with a number.
quotes: { repaired: 1, dropped: 0 }
---
<!-- Generated from the front matter above, which is what the app reads. Edits below are not read back. -->
# Feedback report · Behavioral mock
...
```

Rules: snake_case keys; unknown keys ignored; reading validates with `FeedbackFrontMatterSchema`
and names the dotted field (`front matter: questions.0.score`). The body is regenerated on every
save (D-093). Written atomically; replaced only by a confirmed re-grade (D-090).
