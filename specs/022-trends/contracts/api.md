# API: Trends

## GET /api/trends

Read-only; no AI call; no file written. Answers `TrendsViewSchema` (data-model.md).

```json
{
  "library": true,
  "today": "2026-12-30",
  "from": "2026-11-30",
  "types": [
    { "type": "behavioral", "name": "Behavioral", "mean": 3.4, "sessions": 3,
      "readiness": { "layer": "foundation", "layerName": "Foundation", "round": null, "category": "behavioral",
        "categoryName": "Behavioral", "target": 3.5, "mean": 3.4, "sessions": 3, "label": "almost",
        "previous": 2.9, "trend": "up" } }
  ],
  "weakest": [{ "id": "specifics", "name": "Specifics and metrics", "mean": 2.4, "previous": 1.9, "change": "up" }],
  "delivery": { "answers": 6, "averageSeconds": 220, "fillersPerMinute": 4.1, "previousFillersPerMinute": 6.8,
    "fillersChange": "down", "wpm": 152, "previousWpm": 150, "paceChange": "steady" }
}
```

- Without a library folder: `library: false`, empty `types` and `weakest`, `delivery: null`.
- Errors follow the app's `{ error: { code, message } }` shape (500 only on unexpected failures).

## Changed: plan readiness rows

Every `ReadinessView` the plan, Today, picks and roles answers now also carries `previous` and
`trend` (data-model.md). Labels are unchanged.
