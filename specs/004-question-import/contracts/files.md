# File contract: Import formats (004)

Shown inline on the Choose source step. Unknown keys are ignored. Field names are matched
case-insensitively in CSV headers.

| Field | Also accepted | Type |
|-------|---------------|------|
| text | question | text, required |
| title | | text |
| category | type | category id or name (`people-management`, `people_management`, `People management`) |
| subcategory | | subcategory id or name |
| tracks | | list of `em`, `ic` |
| levels | | list of scale level ids |
| difficulty | | `easy` \| `medium` \| `hard` |
| tags, signals | | list of text |
| follow_ups | followUps | list of text |
| id | | preferred id (lowercase letters, digits, hyphens) |

In CSV cells and plain YAML/JSON strings, lists are separated by `;`.

## Markdown (`.md`) — one question per file (002's question format)

```markdown
---
category: people-management
subcategory: performance
levels: [em, senior_em]
tags: [performance, feedback]
---
Tell me about a time you managed an engineer who was underperforming.
```

## YAML (`.yaml`, `.yml`) and JSON (`.json`)

A list of questions, an object with a `questions` list, or one question object.

```yaml
questions:
  - text: Design a URL shortener.
    category: system-design
  - text: Tell me about a project that failed.
```

## CSV (`.csv`)

```csv
text,category,subcategory,tags
"Design a chat app, with presence",system-design,real-time,chat;websockets
Tell me about a project that failed,,,
```

## Written

Each imported question is written as 003's "Question written by the app" with
`source: imported`; the batch's collection as 003's "Collection written by the app" with
`kind: hand` and a `description`.
