# Data model: Question bank expansion

## Question (file front matter, additions)

| Key | Type | Rule |
|-----|------|------|
| `why_asked` | text | optional; non-empty when present |
| `pitfalls` | list of text | optional; default `[]` |
| `references` | list of Reference | optional; default `[]` |

File key order written by the app: `id, title, category, subcategory, tracks, levels, difficulty, tags, why_asked, signals, pitfalls, follow_ups, references, source, rubric, starter_code, tests` (plus `coding` and unknown keys kept as before).

## Reference

| Key | Type | Rule |
|-----|------|------|
| `title` | text | required |
| `author` | text | optional |
| `publisher` | text | optional |
| `year` | integer | optional, 1900–2100 |
| `url` | http(s) address | optional |
| `accessed` | `YYYY-MM-DD` | optional (seed rule: required when `url` is set) |

Errors name the field path, e.g. `references.1.url`.

## API (camelCase, D-031)

`Question` gains `whyAsked?: string`, `pitfalls: string[]`, `references: Reference[]`. `QuestionSummary` omits all three.

## Taxonomy additions

behavioral: `growth-feedback` Growth & feedback, `delivery-pressure` Delivery & pressure · people-management: `team-health` Team health, `execution-planning` Execution & planning · system-design: `feeds-social` Feeds & social, `transactions` Payments & transactions, `media-files` Media & files, `reliability-ops` Reliability & operations · open-ended: `strengths` Strengths & growth areas, `working-style` Working style, `offer-logistics` Offer & logistics.
