# Files: Company research (018)

## `roles/<slug>/research/<YYYY-MM-DD>-brief.md` (library; written by the app)

```markdown
---
company: Northwind Robotics
title: Senior EM, Autonomy Platform
generated_at: 2026-11-18T09:30:00.000Z
ai: { provider: claude, model: claude-opus-5-5, effort: medium }
dropped: 1
sources:
  - { n: 1, url: "https://northwind.example/blog/fleet-data", title: "Fleet data at Northwind", accessed: 2026-11-18, published: Oct 2026 }
  - { n: 2, url: "https://northwind.example/careers/values", title: "Our values", accessed: 2026-11-18 }
sections:
  - id: products
    findings:
      - { text: "The autonomy platform serves three robot lines; fleet data is the bottleneck.", sources: [1] }
  - id: values
    findings:
      - { text: "Stated values: Safety first, Own the outcome, Teach what you know.", sources: [2] }
suggestions:
  values:
    state: pending
    items:
      - { name: Safety first, description: "Stop the line when a rollout looks unsafe.", sources: [2] }
  persona:
    state: pending
    name: Safety-minded hiring manager
    pushback: medium
    description: "Calm and methodical; digs into the trade-offs behind every safety call."
    rounds: [hiring manager]
    sources: [1]
  questions:
    state: pending
    items:
      - { text: "Tell me about a time you stopped a launch for safety reasons.", category: behavioral, sources: [1] }
  level: { state: pending, text: "Northwind's ladder puts M2 at two to three teams.", sources: [2] }
  process: { state: pending, text: "Candidates report a working-session design round.", sources: [1] }
---
# Northwind Robotics — research brief

Researched 2026-11-18 by claude / claude-opus-5-5 (medium) for "Senior EM, Autonomy Platform".
1 finding without a source was left out.

## Products and strategy

- The autonomy platform serves three robot lines; fleet data is the bottleneck. [1]

…

## Suggestions

- Company values (pending): Safety first — Stop the line when a rollout looks unsafe. [2]
…

## Sources

1. [Fleet data at Northwind](https://northwind.example/blog/fleet-data) — Oct 2026, accessed 2026-11-18
2. [Our values](https://northwind.example/careers/values) — accessed 2026-11-18
```

- The front matter is read and validated (data-model.md Brief); the body is regenerated on each
  save and never read. Problems name the file and the field (`sections.0.findings.0.sources.0`:
  "Source 7 is not in the sources list.").
- A run on the same local day replaces that day's file; older files are kept.

## `roles/<slug>/role.yaml` — new key

```yaml
values:
  - name: Safety first
    description: Stop the line when a rollout looks unsafe.
    sources: ["https://northwind.example/careers/values"]
```

Written after `links`/`job_description` order: placed after `contacts` and `links`, before
`job_description` (key order in contracts of 009 extended). Absent when empty.

## `roles/<slug>/timeline.jsonl` — new kinds

```jsonl
{"at":"2026-12-22T10:00:00.000Z","kind":"researched","sources":12,"file":"2026-12-22-brief.md"}
{"at":"2026-12-22T10:05:00.000Z","kind":"research","action":"accepted","finding":"values","text":"Safety first, Own the outcome"}
{"at":"2026-12-22T10:06:00.000Z","kind":"research","action":"dismissed","finding":"level","text":"Northwind's ladder puts M2 at two to three teams."}
```

Shown as "Researched the company (12 sources)" and "Research: added company values to grading —
Safety first, Own the outcome" / "Research: dismissed the level hint — …" (contracts/ui.md).

## `personas/<role-slug>-<name>.md` (library)

```markdown
---
name: Safety-minded hiring manager
kind: interviewer
pushback: medium
rounds: [hiring manager]
source: research
role: northwind-robotics-senior-em-autonomy-platform
sources: ["https://northwind.example/blog/fleet-data"]
---
Calm and methodical; digs into the trade-offs behind every safety call.

Built from research on Northwind Robotics (2026-11-18). Candidate reports, not a real person.
```

## `questions/<category>/<subcategory>/<id>.md` — new keys

```yaml
source: research
verified: false
source_url: "https://northwind.example/blog/fleet-data"
```

`verified` and `source_url` are kept when the question is edited in the form (unknown-key rule,
D-047).

## `collections/reported-<company>.yaml`

```yaml
name: "Reported: Northwind Robotics"
description: Questions candidates report from Northwind Robotics interviews, collected by research. Unverified.
kind: hand
questions: [tell-me-about-a-time-you-stopped-a-launch]
```

## Prompts

| File | Job | Variables |
|------|-----|-----------|
| `prompts/research/system.md` | research | — |
| `prompts/research/company.md` | research | company, title, track_name, level_name, app_level, job_description, today, categories |
| `prompts/grader/session.md` | grader | + company_values |

## Fixtures

- `e2e/fixtures/ai-script.yaml`: `research/system` answer (five sections, one finding without a
  source, one with a malformed URL, values, persona, three questions — one a duplicate of a seed
  question — level and process hints); `grader/system` becomes cases: prompts with "# Company
  values" get a grade with a `company-values` dimension.
- `e2e/fixtures/library/roles/northwind-robotics-senior-em-autonomy-platform/research/2026-11-18-brief.md`
  (screenshots; values accepted state not set).
- `apps/server/src/research/fixtures/` recorded answers: `answer-ok.json`,
  `answer-missing-citations.json`, `answer-bad-url.json`.
