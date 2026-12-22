# Files: Re-plan (014)

Additive changes to 012's `plans/main/` files; files written by 012 still load.

## `plan.yaml`

```yaml
weeks:
  - theme: People management depth
    extra_minutes: 120          # Add time: this week has 5 h + 2 h
    items:
      - id: i6
        title: Managing an underperformer
        # … 012 fields …
        rolled: true            # moved forward once by the roll forward; never rolls again
```

## `changes.jsonl`

```jsonl
{"id":"p5","at":"2026-12-23T08:00:00.000Z","source":"auto-adjust","summary":"Moved 1 missed item forward: Estimates drill → Thu.","reason":"You were slightly behind, so missed items moved to days with room.","before":{"items":[{"id":"i10","week":1,"day":"mon"}]},"after":{"generated":"2026-12-21T09:00:00.000Z","items":[{"id":"i10","week":2,"day":"thu"}]}}
{"id":"p6","at":"2026-12-24T19:00:00.000Z","source":"re-plan","summary":"Re-plan: Trim to essentials (3 dropped, 1 moved)","reason":"Keep 4 must-do items, drop 3 lower-impact ones. Still 5 h/week.","before":{"plan":{"…":"the previous plan"}},"after":{"generated":"2026-12-24T19:00:00.000Z"},"details":["Dropped “Read Kestrel's blog” (research can wait)","Moved “Estimates drill” from week 2 to week 3 (no room in week 2)"]}
```

## `proposal.yaml` (rebuild)

```yaml
option: rebuild
basis: 3f9a0c2b7d1e4a55
made: 2026-12-24T19:00:00.000Z
ai: { provider: claude, model: claude-opus-5-5, effort: high }
plan: { … PlanFile … }
notes: { i12: "Design first: the onsite is in 3 weeks." }
warnings: ["Week 2: left out “Second design mock” (over 5 h)"]
```

## Prompts: `prompts/planner/`

| File | Job | Variables |
|------|-----|-----------|
| `replan.md` (new) | planner | today, weeks, this_week, weekly_minutes, practice_days, rules, layers, done, missed, scores, roles, categories, collections, questions |

The system prompt stays `planner/system.md` (012).

## Fixtures

- `e2e/fixtures/ai-script.yaml`: unchanged (rebuild is covered by unit tests with the fake
  provider; E2E covers Trim).
- Screenshots: `e2e/screenshots/behind.screenshot.ts` rewrites the fixture plan's `start` one
  week earlier in the screenshot library before capturing.
