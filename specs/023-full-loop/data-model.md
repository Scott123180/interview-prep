# Data model: Full loop

All schemas live in `packages/shared/src/loops.ts` unless noted.

## StandardLoopRound (scale data, `content.ts`)

| Field | Type | Rule |
|-------|------|------|
| name | text 1-80 | shown as the round's name |
| type | entity id | a taxonomy category; unknown → round left out at use (R3) |
| persona | entity id, optional | an interviewer persona; unknown or missing → general default |

`TrackDefinition.loop?: StandardLoopRound[]` (1 to 8).

## LoopLink (setup and session front matter)

| Field | Type | Rule |
|-------|------|------|
| id | entity id | the loop file's id |
| round | int ≥ 1 | this session's round number |
| of | int 1-8 | the loop's round count; round ≤ of |

`PracticeSetup.loop?`, `SessionFrontMatter.loop?`, `HistoryEntry.loop: LoopLink | null`,
`SessionFact.loop: LoopLink | null`, `SessionFact.signal: HiringSignal | null`.

## PlannedRound (form state, pure builders)

| Field | Type | Rule |
|-------|------|------|
| name | text | the role round's or standard round's name |
| type | entity id or null | null = left out |
| persona | entity id | an interviewer allowed for the role |
| roleRound | text, optional | the role round this one is part of, when one role round lists several interviews (D-387) |

A role round whose name lists two or more comma-separated interviews naming a type
("Onsite: values, system design, coding") becomes one planned round per part, named
"<prefix>: <part>", each with `roleRound` = the role round's name (D-387).

`roleLoopRounds(rounds, ctx) → { rounds: PlannedRound[]; extra: number }`,
`standardLoopRounds(loop, ctx) → PlannedRound[]`; `ctx` = available types (categories without
`LATER_TYPES`), personas, role slug.

## LoopRequest (`POST /api/loops`)

| Field | Type | Rule |
|-------|------|------|
| level | level id | on the scale |
| length | SessionLength | default 45 min in the form; per round via `roundLength` |
| answerBy | AnswerBy, optional | every round |
| interviewerVoice | boolean, optional | every round |
| role | `{ slug }`, optional | active role (011 rules) |
| rounds | `{ name, type, persona, roleRound? }[]` 1-8 | type not `full-loop`; each checked (R4) |

## LoopFile (`loops/<id>.yaml`, contracts/files.md)

| Field | Type | Rule |
|-------|------|------|
| id | entity id | equals the file name |
| created | ISO time | |
| role | entity id, optional | |
| level | level id | |
| length | `{ minutes }` or `{ questions }` | 006's file length |
| answer_by | AnswerBy, optional | |
| interviewer_voice | boolean, optional | |
| rounds | 1-8 of `{ name, type, persona, role_round?, session? }` | session = the round's session id once started; role_round = the role round it is part of (D-387) |

## LoopView (`GET /api/loops/:id`)

| Field | Type | Rule |
|-------|------|------|
| id, file | string | |
| title | string | "<Company> · <Level> loop" or "<Level> loop" |
| role | `{ slug, name }` or null | name = company, slug when the role is gone |
| level | `{ id, name }` | |
| createdAt | ISO time | |
| rounds | LoopRoundView[] | in order |
| next | int or null | first round with no valid session |
| running | int or null | the round whose session is active |
| finished | boolean | every round has a session and none is active |
| debrief | LoopDebrief or null | when every round has a report |

LoopRoundView: `number`, `name`, `type {id,name}`, `persona {id,name}`, `minutes` (number or null
for a question count), `session` (id or null), `status` (`not-started` or a SessionStatus),
`report` (`{ signal, score }` or null; score is the mean rubric score, 1 decimal, or null).

LoopDebrief: `signal` (HiringSignal), `strongest` and `weakest` (round numbers or null).

## State

Round: not-started → active → completed | ended-early | interrupted. A session that disappears
returns its round to not-started. Loop: in progress while `next` or `running` is set; finished
otherwise. Nothing but the session ids is ever written after creation.
