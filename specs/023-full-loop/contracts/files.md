# Files: Full loop

## loops/<id>.yaml (new, library)

```yaml
id: 2026-12-30-northwind-loop
created: 2026-12-30T09:00:00.000Z
role: northwind            # optional
level: senior_em
length: { minutes: 45 }    # or { questions: 3 }
answer_by: typing          # optional
interviewer_voice: false   # optional
rounds:
  - name: Values
    type: behavioral
    persona: bar-raiser
    session: 2026-12-30-behavioral-bar-raiser   # once started
  - name: "Onsite: system design"
    type: system-design
    persona: staff-engineer
    role_round: "Onsite: system design, coding"   # optional: the role round it is part of (D-387)
```

Validated by `LoopFileSchema`; a failure names `loops/<id>.yaml` and the field path. Written
atomically (temporary file, then rename) through one queue. Only `session` values change after
creation.

## sessions/<id>/session.md (changed)

Front matter gains, for loop rounds only:

```yaml
loop: { id: 2026-12-30-northwind-loop, round: 2, of: 4 }
```

## scale.yaml (changed)

Each track may hold `loop:` (1-8 `{ name, type, persona? }`). Built-in seeds:

- em: Recruiter screen (open-ended, friendly-recruiter), Hiring manager (people-management,
  hiring-manager), Behavioral (behavioral, bar-raiser), System design (system-design,
  staff-engineer)
- ic: Recruiter screen (open-ended, friendly-recruiter), Coding (coding, staff-engineer), System
  design (system-design, staff-engineer), Behavioral (behavioral, bar-raiser)
