# Data model: Practice for a role

## Theme (shared `ThemeSchema`)

| Field | Type | Rules |
|-------|------|-------|
| name | string | 1–60 characters, trimmed |
| keywords | string[] | 1–6 items, each 1–40 characters |
| quote | string \| null | exact passage of the job description (≤ 300); null for themes you added |
| setBy | `ai` \| `you` | `you` when added or changed by the person |

## RoleThemes (API, camelCase; file in contracts/files.md)

| Field | Type | Notes |
|-------|------|-------|
| status | `suggested` \| `confirmed` | |
| themes | Theme[] | 1–8 |
| extractedWith | AiUsed \| null | provider, model, effort of the extraction job; null for hand-written files |
| extractedAt | string \| null | ISO |
| confirmedAt | string \| null | ISO |
| jobDescriptionHash | string \| null | 16 hex characters |
| leftOut | number | themes dropped because their quote was not found |

## ThemesAnswer (extraction job output)

`{ themes: [{ name, keywords, quote }] }`, 1–12 items (at most 8 kept after quote checks).

## ThemesInput (PUT body)

`{ themes: [{ name, keywords, quote? }] }`, 1–8 items, names unique (case-folded).

## RoleDetail additions

| Field | Type |
|-------|------|
| themes | RoleThemes \| null |
| themesIssue | FileIssue \| null (themes.yaml invalid) |
| themesStale | boolean (fingerprint ≠ current job description, or job description removed) |
| extraction | AiUsed (the extraction job's setting) |

## PracticeSetup addition

`role?: { slug: EntityId, round?: string (1–80) }`

## SessionView.labels addition

`role?: string` — the role's company, when the session is for a role.

## Session front matter additions

`role?: EntityId`, `round?: string (1–80)`.

## TimelineEvent `practiced`

`{ at, kind: 'practiced', session: EntityId, mock: string (type name, ≤ 80), round?: string (≤ 80), via? }`

## History additions

- `HistoryQuery.role?: string`
- `HistoryEntry.role: { id, name } | null`, `HistoryEntry.round: string | null`
- `HistoryOptions.roles: { id, name }[]`

## Content additions

- Category (taxonomy): `rounds?: string[]` — words naming this type in a round's name.
- Persona front matter: `rounds?: string[]` — words naming this interviewer in a round's name.

## State: themes

```
(none) --Extract--> suggested --Confirm/Save--> confirmed
suggested|confirmed --Extract again--> suggested (replaces)
confirmed --Save edits--> confirmed
any --job description edited--> stale flag (status unchanged; confirmed themes still used)
```
