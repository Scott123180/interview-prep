# Data model: Roles pipeline

API objects are camelCase (`packages/shared/src/rolesApi.ts`); files are snake_case
(`contracts/files.md`, `packages/shared/src/roles.ts`).

## Stage

`researching | applied | screening | interviewing | offer | closed`, labels Researching, Applied,
Screening, Interviewing, Offer, Closed. Active = every stage but closed.

## Role

| Field | Type | Rules |
|-------|------|-------|
| slug | string | folder name, `ENTITY_ID_PATTERN`, never changes |
| company | string | 1–120 chars, required |
| title | string | 1–160 chars, required |
| track | `em` \| `ic` | required |
| levelName | string \| null | ≤ 40 chars, the company's own level ("M2", "L6") |
| level | LevelMapping \| null | the mapping on the app scale |
| suggestion | LevelSuggestion \| null | a newer AI suggestion, only while `level.status` is confirmed |
| stage | Stage | default researching |
| applied | `YYYY-MM-DD` \| null | |
| next | `{ date: YYYY-MM-DD, label: string ≤ 80 }` \| null | set by hand |
| rounds | `{ name ≤ 80, date: YYYY-MM-DD \| null, done: boolean }[]` | ≤ 20 |
| contacts | `{ name ≤ 80, relation ≤ 80 \| null, email \| null }[]` | ≤ 30 |
| links | `{ label ≤ 80, url: http(s) URL }[]` | ≤ 20 |
| jobDescription | string \| null | ≤ 50,000 chars |
| notes | string \| null | ≤ 10,000 chars |
| lesson | string \| null | ≤ 200 chars, one line |
| archived | boolean | default false |
| created, updated | ISO datetime | set by the app |

## LevelSuggestion (an AI answer as stored)

| Field | Type |
|-------|------|
| id | level id on the role's track |
| confidence | `low \| medium \| high` |
| rationale | string ≤ 400 |
| evidence | `{ source: job_description \| level_name \| title \| company_ladder, text ≤ 300 }[]`, 1–6 |
| forLevelName | the role's levelName when suggested (null when none) |
| at | ISO datetime |

## LevelMapping

LevelSuggestion fields (confidence, rationale, forLevelName optional; evidence may be empty) plus:

| Field | Type |
|-------|------|
| status | `suggested \| confirmed` |
| setBy | `ai \| you` |
| confirmedAt | ISO datetime \| null |

State transitions:

```
(none) --suggest--> level{suggested, ai}
level{suggested} --suggest--> level{suggested, ai} (replaced)
level{suggested} --confirm(same id)--> level{confirmed, ai}
level{suggested} --confirm(other id)--> level{confirmed, you, evidence kept}
(none) --confirm(id)--> level{confirmed, you, no evidence}
level{confirmed} --suggest--> level{confirmed} + suggestion
level{confirmed} + suggestion --confirm(id)--> level{confirmed, ai if id = suggestion.id else you}, suggestion cleared
edit(track changed) --> level/suggestion dropped when their id is not on the new track
```

## CalibrationAnswer (AI output, validated per call)

`{ level: enum(track level ids), confidence, rationale, evidence[1..6] }`.

## TimelineEvent

Common: `at` (ISO datetime), `kind`. Kinds and their fields:

| kind | fields | sentence |
|------|--------|----------|
| created | stage | "Role added in Researching" |
| stage | from, to | "Moved from Applied to Screening" |
| note | text (1–2,000) | the text |
| level-suggested | level, confidence | "Level suggested: Senior EM (high confidence)" |
| level-confirmed | level, by (ai \| you) | "Level confirmed: Senior EM" (+ " (your choice)") |
| edited | fields (names) | "Details edited: title, rounds" |
| archived | — | "Archived" |
| restored | — | "Restored" |

## RoleSummary (board card)

slug, company, title, track, stage, levelName, level `{ id, name, status } | null` (name null
when the id is not on the scale), suggestion pending (boolean), next `{ date, label } | null`,
lesson, archived.

## RoleList

`{ roles: RoleSummary[], issues: { file, field, message }[], library: boolean }`.

## RoleDetail

`{ role: Role, file, timeline: TimelineEvent[], timelineIssues: { file, field, message }[], next,
track: { id, name, levels: { id, name, summary }[] }, stale: boolean, calibration: AiUsed }`
where `stale` = a pending candidate's `forLevelName` differs from the current `levelName`, and
`calibration` is the job's provider/model/effort (shown under Suggest level).
