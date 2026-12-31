# Data model: System design round in one window

No library or API change. One browser preference is added:

| Key | Where | Shape | Notes |
|---|---|---|---|
| `interview-prep.workspace.design` | localStorage | `{ problem: 25-60, console: 15-70 }` | the design round's split (problem width, notes height), clamped on read; D-564 |
