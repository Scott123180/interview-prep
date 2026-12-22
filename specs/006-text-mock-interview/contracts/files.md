# Files: sessions, personas and interviewer prompts (006)

## Library: `sessions/<YYYY-MM-DD>-<type>-<persona>[-n]/session.md`

```markdown
---
id: 2026-12-21-behavioral-hiring-manager
started: 2026-12-21T09:30:00.000Z
ended: 2026-12-21T09:52:10.000Z        # once ended
status: completed                      # active | completed | ended-early
type: behavioral
level: senior_em
persona: hiring-manager
pushback: medium
feedback: end
length: { minutes: 35 }                # or { questions: 3 }
source: { kind: category, subcategory: conflict }   # collection: <id> | question: <id> | kind: random
ai: { provider: claude, model: claude-opus-5-5, effort: low }
paused_ms: 0
questions: [behavioral-disagree-manager, behavioral-cross-team-conflict]
---
# Behavioral mock interview

## Question 1 · Disagreeing with your manager

**Interviewer:** Hi, thanks for joining. Tell me about a time you disagreed with your manager.

**You:** At the time, our team was …

Second paragraph of the answer.

**Interviewer (follow-up):** What would you do differently?

**You:** …

## Question 2 · Cross-team conflict

**Interviewer:** Thanks. Next: …

## Closing

**Interviewer:** That's all the time we have. Thank you!
```

Rules: a message's lines that start with `\`, `#` or `**` are written with one extra leading `\`
and read back without it. Messages are separated by a blank line. The first interviewer message of
a question section is the question; `(follow-up)` marks follow-ups. `questions[n-1]` is the id of
section `Question n`. Reading validates the front matter (`SessionFrontMatterSchema`) and the
transcript structure; problems name the file and the field (`front matter: length` /
`transcript: line 12`).

## Library: `sessions/<id>/scratchpad.md`

Plain Markdown, the person's notes as typed (no front matter), at most 100 000 characters. Never
sent to the AI.

## Built-in: `content/personas/<id>.md` (002 persona format)

```markdown
---
name: Bar raiser
kind: interviewer
pushback: high
---
Holds a high bar for evidence. Asks for specifics, numbers and your own role …
```

Seeded: `friendly-recruiter` (low), `hiring-manager` (medium), `bar-raiser` (high),
`staff-engineer` (medium).

## Prompts: `prompts/interviewer/*.md` (005 prompt format, `job: interviewer`)

| File | Variables | Sent as |
|------|-----------|---------|
| `system.md` | persona_name, persona_description, pushback, type_name, type_guidance, level_name, level_summary, question_count, max_follow_ups | the conversation's system prompt (`promptId: interviewer/system`) |
| `types/<category>.md`, `types/default.md` | — | `type_guidance` |
| `open.md` | question_number, question | first message |
| `answer.md` | answer, instruction | message after each answer |
| `step-follow-up-or-next.md` | follow_ups_left, suggested_follow_ups, question_number, question | `instruction` |
| `step-next.md` | question_number, question | `instruction` |
| `step-follow-up-or-close.md` | follow_ups_left, suggested_follow_ups | `instruction` |
| `step-close.md` | reason | `instruction` |
| `resume.md` | transcript, message | first message of a restarted conversation (Try again) |

Turn markers the system prompt asks for: `[[FOLLOW_UP]]`, `[[NEXT]]`, `[[END]]` at the very start
of a reply (D-075).

## Later additions

- Feature 016 (voice answers) adds two optional front matter keys, `answer_by` and `delivery`
  (one entry per voice answer), and an optional `audio/` folder beside `session.md`. Files without
  them read exactly as before. See `specs/016-voice-answers/contracts/files.md`.
