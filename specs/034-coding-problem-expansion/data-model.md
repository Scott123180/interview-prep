# Data model: Coding problem expansion

## Coding question file (`content/questions/coding/<subcategory>/<id>.md`)

Front matter as 021/032/033, all keys snake_case:

| Key | Rule (built-in problems) |
|-----|--------------------------|
| `id`, `title`, `category: coding`, `subcategory` | subcategory is one of the 15 coding ids |
| `tracks`, `levels`, `difficulty` | D-535: easy → `[senior, staff]`; medium/hard → all four IC levels; EM set adds `em` track with `em`, `senior_em` |
| `tags` | pattern tags (e.g. `trie`, `union-find`, `topological-sort`) |
| `why_asked` | required |
| `signals` | ≥ 3 |
| `pitfalls` | ≥ 2 |
| `follow_ups` | ≥ 2 |
| `references` | ≥ 1; web: title, publisher or author, url, accessed; book: title, author, year |
| `coding.signature` | neutral signature, may use `ListNode`, `TreeNode`, `ListNode[]`, `TreeNode[]` |
| `coding.todo` | starter comment |
| `coding.examples` | 1–10 (built-in: 2–3) |
| `coding.hidden` | 6–30 for built-in problems, with names on edge cases |
| `coding.constraints` | ≥ 1 |
| `coding.hints` | 3–4, nudge → approach → pseudocode (→ detail) |
| `coding.complexity` | `{ time, space }` required for built-in problems |
| `coding.compare` | `exact` (default) or `unordered` |

Body: statement in our own words with one example block.

## Neutral types (`codingTypes.ts`)

`TypeRef = scalar | list(T) | map(T) | node(ListNode | TreeNode)`.

- Allowed node positions: `ListNode`, `TreeNode`, `ListNode[]`, `TreeNode[]` (as parameter or return).
- JSON form: `ListNode` → `int[]` of values in order; `TreeNode` → level-order `(int | null)[]`, first value not null; `[]` → no node.
- Output: harness `null` for a node type → `[]` (`nodeResult`); trees trimmed of trailing nulls.

## Reference solution (`apps/server/src/coding/reference/<id>.py`)

One file per coding problem with tests; defines the signature's function; may use the harness's
`ListNode`/`TreeNode`. Every problem file has one, and every reference file has a problem.

## Runner stdin config

`{ fn, tests, memory_bytes, types? }`, where `types` is the list of parameter type texts
(`["ListNode", "int"]`) when the problem has a neutral signature.
