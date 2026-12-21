# File contract: Question bank (003)

The formats are 002's ([files.md](../../002-content-library/contracts/files.md)). This page
fixes how the app writes them.

## Question written by the app

`<library>/questions/<category>/<subcategory>/<id>.md`

```markdown
---
id: handling-a-missed-deadline
title: Handling a missed deadline
category: behavioral
subcategory: failure
tracks: [em, ic]
levels: [em, senior]
difficulty: medium
tags: [deadlines, communication]
signals:
  - Raised the risk early
follow_ups:
  - What would you do differently?
source: mine
---
Tell me about a time your team missed a deadline.
```

- Keys in the order shown, then `rubric`, `starter_code`, `tests`, then unknown keys kept from
  the previous version of the file. Empty lists and unset fields are left out.
- A library copy of a built-in question keeps the built-in `id` and `source: built-in`.

## Collection written by the app

`<library>/collections/<id>.yaml`

```yaml
name: Northwind loop
kind: hand
questions:
  - people-underperformer
  - design-rate-limiter
```

## Sessions (read only, until M2)

`<library>/sessions/<folder>/session.md` — only the front matter `questions:` list of question
ids is read, to decide what has been practiced.
