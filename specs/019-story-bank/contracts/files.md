# Files: Story bank (019)

## `stories/<slug>.md` (library only)

```markdown
---
title: On-call engineer turnaround
competencies: [performance, growth-mentoring]
tracks: [em]
roles: [northwind-robotics-senior-em-autonomy-platform]
metrics: [0 missed pages in 60 days]
strength: 4
last_rehearsed: 2026-12-20
source: feedback            # manual | feedback | inbox | coach
source_ref: 2026-12-09-behavioral-hiring-manager
draft: true                 # only for inbox drafts not yet saved
created: 2026-12-20T09:00:00.000Z
updated: 2026-12-20T09:00:00.000Z
---
Optional notes before the first part.

## Situation

6-person platform team; one engineer missed 12 pages in a month.

## Task

Fix reliability without losing the engineer.

## Action

Diagnosed: no runbooks and new to the stack. 30-day plan, pairing, runbook ownership.

## Result

0 missed pages in 60 days. Promoted a year later.
```

- Only top-level `*.md` files; hidden files skipped. Heading match is case-insensitive
  (`## situation`); other headings stay inside the part they follow. Missing parts are empty.
- Errors name the file and the field (`strength`, `competencies.2`, `(file)`).
- Unknown front matter keys are kept on save. Absent optional keys = empty/null/false.
- The slug is the file name; new files take `slugify(title)` (≤ 60 characters, `story` when empty,
  `new` reserved), numbered `-2`, `-3` on collision.

## Session front matter (006) — addition

`story: <slug>` when the session is a story rehearsal.

## Feedback front matter (007) — addition

```yaml
story:
  slug: on-call-engineer-turnaround
  title: On-call engineer turnaround
  points:
    - { label: Situation, text: "6-person platform team…", landed: true, note: Clear setup. }
    - { label: Metric, text: 0 missed pages in 60 days, landed: false, note: The number was not said. }
    - { label: Task, text: "…", landed: null, note: not judged }
```

## Inbox change log (010) — addition

```jsonl
{"id":"c4","at":"…","item":"2026-12-21-2025-review","suggestion":"s2","role":"","story":"hired-6-in-a-quarter","type":"story-candidate","summary":"Draft story: Hired 6 in a quarter","before":null,"after":{"slug":"hired-6-in-a-quarter","updated":"2026-12-21T10:00:00.000Z"}}
```

## Plan item (012) — addition

`story: <slug>` (optional) on an item; story items link to it.

## Coach conversation (015) — addition

`sources.stories: true|false` (absent = false).

## Prompts

- `prompts/interviewer/story-context.md` (variables `title`, `competencies`): rendered into the new
  `story_context` variable of `prompts/interviewer/system.md`; empty for other sessions.
- `prompts/grader/session.md`: new `story` variable (empty for other sessions); `system.md` explains
  `storyPoints`.
- `prompts/extraction/inbox-item.md`: new `competencies` variable; `inbox-system.md` describes
  `story-candidate`.
