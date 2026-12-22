# Files: Prep plan (012)

Library folder only. Written by the app, hand edits allowed; validation errors name the file and
the field path (`weeks.1.items.0.minutes`).

## `plans/main/intake.yaml`

```yaml
tracks: [em, ic]
target_levels: { em: senior_em, ic: staff }
weeks: 4                      # or: until: 2027-01-31
weekly_hours: 5
days: [mon, wed, thu, sat]
level_today: em               # optional
current_role: EM, 2 teams, 11 engineers · 5 years managing   # optional
roles: [northwind-robotics-senior-em-autonomy-platform]
self_ratings: { behavioral: 4, people-management: 3, system-design: 2, coding: 3 }
notes: |                      # optional
  Résumé or career notes …
saved: 2026-12-21T09:00:00.000Z
```

## `plans/main/plan.yaml`

```yaml
start: 2026-12-21              # Monday of week 1
weekly_minutes: 300
rules: { practice_days: [mon, wed, thu, sat], max_mocks_per_week: 3, foundation_floor: 25 }
generated: 2026-12-21T09:01:00.000Z
generated_with: { provider: claude, model: claude-opus-5-5, effort: high }
note: Northwind's onsite is the nearest hard date, so its design mock comes first.
layers:
  - id: foundation
    summary: Baseline, six core stories, fundamentals at Senior EM and Staff.
  - id: northwind-robotics-senior-em-autonomy-platform
    summary: Data-platform design, values, a safety story.
    rounds: [{ name: "Onsite (5 rounds)", date: 2027-01-14 }]
weeks:
  - theme: Baseline and core stories
    items:
      - id: i1
        title: Baseline behavioral mock
        layer: foundation
        kind: mock
        minutes: 35
        day: mon
        category: behavioral
        reason: Measured scores replace your self-ratings.
        status: done             # hand state only; done from a session is never stored
      - id: i2
        title: Design mock: fleet telemetry pipeline
        layer: northwind-robotics-senior-em-autonomy-platform
        also: [foundation]
        kind: mock
        minutes: 45
        day: sat
        category: system-design
        round: "Onsite (5 rounds)"
        condition: If they move you to the onsite   # optional
        reason: The onsite has a design round.
readiness:
  - { layer: foundation, category: behavioral, target: 3.5 }
  - { layer: northwind-robotics-senior-em-autonomy-platform, round: "Onsite (5 rounds)", category: behavioral, target: 4 }
```

## `plans/main/changes.jsonl`

```jsonl
{"id":"p1","at":"2026-12-21T09:01:00.000Z","source":"generation","summary":"Built your plan: 4 weeks, foundation + 1 role overlay","reason":"Northwind's onsite is the nearest hard date, so its design mock comes first.","before":{"plan":null},"after":{"generated":"2026-12-21T09:01:00.000Z"},"trimmed":[{"week":2,"title":"Second design mock","why":"over 5 h"}]}
{"id":"p2","at":"2026-12-22T08:00:00.000Z","source":"auto-adjust","summary":"Northwind Robotics's Onsite (5 rounds) moved from Jan 14 to Jan 21: 2 items moved 1 week later.","reason":"Items follow their round's date.","before":{"items":[{"id":"i2","week":3,"day":"sat"}]},"after":{"items":[{"id":"i2","week":4,"day":"sat"}]},"round":{"layer":"northwind-robotics-senior-em-autonomy-platform","name":"Onsite (5 rounds)","from":"2027-01-14","to":"2027-01-21"}}
{"id":"p3","at":"2026-12-22T08:05:00.000Z","source":"rules","summary":"Rules: practice days Mon, Wed, Thu (was Mon, Wed, Thu, Sat); 1 item moved","before":{"rules":{"practice_days":["mon","wed","thu","sat"],"max_mocks_per_week":3,"foundation_floor":25},"items":[{"id":"i2","week":4,"day":"sat"}]},"after":{"rules":{"practice_days":["mon","wed","thu"],"max_mocks_per_week":3,"foundation_floor":25},"items":[{"id":"i2","week":4,"day":"thu"}]}}
{"id":"p4","at":"2026-12-22T08:06:00.000Z","undo":"p3"}
```

A revision line's `before` holds `{ "plan": <the previous plan file as JSON> }`.

## Prompts: `prompts/planner/`

| File | Job | Variables |
|------|-----|-----------|
| `system.md` | planner | — |
| `plan.md` | planner | today, weeks, weekly_minutes, practice_days, rules, direction, level_today, current_role, self_ratings, scores, notes, roles, categories, collections, questions |

## Fixtures

- `e2e/fixtures/ai-script.yaml` `planner/system`: one answer for the E2E journey (foundation and
  `heron-labs-senior-em` items; week 1 holds a Heron behavioral mock on question
  `behavioral-led-incident`).
- `e2e/fixtures/plan-library/plans/main/` (screenshots only): intake, plan (start 2026-12-21,
  Northwind and Kestrel overlays, readiness targets) and changes (generation, auto-adjust).

## Later additions

Feature 014 (re-plan) adds `rolled` to items, `extra_minutes` to weeks, the `re-plan` change
source with `details`, and `plans/main/proposal.yaml`. See `specs/014-replan/contracts/files.md`.
