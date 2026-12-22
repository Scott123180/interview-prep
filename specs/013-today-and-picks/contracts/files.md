# Files: Today and the coach's pick (013)

## `plans/main/picks.yaml`

Written by the app (atomic rewrite); safe to delete (the next open words the picks again).

```yaml
day: 2026-12-22
generated_at: 2026-12-22T08:10:00.000Z
basis: 3f9a0c2b7d1e4a55
wording: coach            # or template (then failure says why)
ai: { provider: claude, model: claude-opus-5-5, effort: medium }
picks:
  - key: item:i2
    title: Pitch and "why Kestrel" run
    score: 107
    parts: { base: 50, day: 10, round: 42, variety: -10, readiness: 15 }
    reasons:
      - Kestrel's recruiter screen is tomorrow, so your pitch matters most tonight.
not_today: []
```

## Prompts

- `prompts/coach/picks-system.md` (`job: coach`): the coach's voice and rules (only reword the
  facts given, no new facts, 1-3 reasons of at most 160 characters, plain and calm, no streaks or
  guilt; order the candidates best first).
- `prompts/coach/picks.md` (`job: coach`, variables `today`, `candidates`): the numbered
  candidates with their facts.
