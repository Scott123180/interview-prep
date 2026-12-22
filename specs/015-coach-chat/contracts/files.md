# Files: Coach chat (015)

## Library `coach/<YYYY-MM-DD>-<mode>-<slug>.md`

```markdown
---
mode: debrief
title: What should I work on after this one?
created: 2026-12-22T10:00:00.000Z
updated: 2026-12-22T10:01:30.000Z
sources:
  plan: true
  roles: [northwind-robotics-senior-em-autonomy-platform]
  sessions: true
  inbox: false
ai: { provider: claude, model: claude-opus-5-5, effort: medium }
session: 2026-12-09-behavioral-hiring-manager
proposals:
  - id: c1
    message: 1
    summary: Add a results drill this week
    state: applied
    change: p7
    at: 2026-12-22T10:02:00.000Z
    changes:
      - { op: add, week: 2, title: Close with a number drill, kind: drill, minutes: 30, layer: foundation, category: behavioral, reason: "2 of 4 answers had no result" }
---
# What should I work on after this one?

## You · 2026-12-22T10:00:00.000Z

What should I work on after this one?

## Coach · 2026-12-22T10:00:20.000Z

Your structure is solid. The gap is the result…
```

- The id is the file name without `.md`. `session` (debrief) or `question` (prep) name the subject.
- A message line that starts with `#` is written as `\#…` and read back without the backslash.
- `## Coach · <ISO> · stopped` marks a reply stopped by the person.
- Validation errors name the file and the field (`proposals.0.state`, `body`).

## Prompts `prompts/coach/`

| File | Job | Variables | Use |
|---|---|---|---|
| `system.md` | coach | — | shared persona, rules, the `<plan-change>` format |
| `ask.md`, `check-in.md`, `debrief.md`, `prep.md` | coach | — | appended to the system prompt per mode |
| `context.md` | coach | `context` | the context block placed before a message when it changed |
| `resume.md` | coach | `transcript`, `message` | first message of a new conversation for a saved one |

## Plan files (012/014 additions)

- `changes.jsonl` lines may have `source: coach`.
- `plan.yaml` weeks: `extra_minutes` from −2400 to 1200; the week's time (weekly + extra) must be
  0 or more.
