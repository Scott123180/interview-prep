# File contract: Content library (002)

Both roots (built-in `content/` and the library folder) share this layout. Hidden files and
folders (name starts with `.`) are ignored everywhere. Unknown keys are ignored.

```text
taxonomy.yaml
scale.yaml
questions/**/<slug>.md        any depth; folder is for organization only
collections/<slug>.yaml|.yml
rubrics/<slug>.yaml|.yml
personas/<slug>.md
```

## Question (`questions/**/*.md`)

```markdown
---
id: people-underperformer          # optional; defaults to the file name
title: Managing an underperformer  # optional; defaults to the first line of the text
category: people-management        # required
subcategory: performance           # required
tracks: [em]                       # em, ic; default both
levels: [em, senior_em]            # scale level ids; empty or missing = any level
difficulty: medium                 # easy | medium | hard; optional
tags: [performance, feedback]
why_asked: Handling performance is a core management duty.   # optional (032)
signals:                           # what a good answer shows
  - Diagnosed the cause before acting
pitfalls:                          # optional list of common mistakes (032)
  - Waited too long to address it
follow_ups:
  - What if the plan hadn't worked?
references:                        # optional list of cited sources (032)
  - title: The Manager's Path      # required
    author: Camille Fournier       # author and/or publisher
    publisher: O'Reilly
    year: 2017                     # optional integer 1900-2100
  - title: Some article
    publisher: Example blog
    url: https://example.com/post  # optional http(s) address
    accessed: 2026-12-31           # optional YYYY-MM-DD, the day the page was read
rubric: people-management          # optional; a rubric id
source: mine                       # built-in | mine | imported | ai; optional
starter_code: "def solve(...):"    # coding only, optional
tests:                             # coding only, optional
  - { input: "...", expected: "..." }
---
Tell me about a time you managed an engineer who was underperforming.
```

## Taxonomy (`taxonomy.yaml`)

```yaml
categories:
  - id: behavioral
    name: Behavioral
    description: STAR stories, values, collaboration
    subcategories:
      - { id: leadership, name: Leadership }
```

A library taxonomy extends the built-in one (merge by id).

## Scale (`scale.yaml`)

```yaml
tracks:
  em:
    name: Engineering manager
    levels:
      - { id: em, name: EM, summary: Runs one team well ... }
  ic:
    name: Individual contributor
    levels:
      - { id: senior, name: Senior, summary: ... }
```

A valid library scale replaces the built-in one.

## Rubric (`rubrics/<id>.yaml`)

```yaml
name: Behavioral
categories: [behavioral]
dimensions:
  - id: structure
    name: Structure
    description: Situation, task, action, result, in that order and briefly.
    expectations:
      senior: Clear STAR with a measurable result.
```

## Persona (`personas/<id>.md`)

```markdown
---
name: Bar raiser
kind: interviewer      # interviewer | coach
pushback: high         # low | medium | high; default medium
voice: en_US-ryan      # optional
---
Probes every claim for evidence and asks "what would you do differently?"
```

## Collection (`collections/<id>.yaml`)

```yaml
name: Northwind loop
kind: hand              # hand | coach | import | smart; default hand
questions: [people-underperformer, design-rate-limiter]
# or, instead of questions:
# filter: { category: system-design, track: ic }
```
