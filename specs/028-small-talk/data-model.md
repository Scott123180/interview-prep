# Data model: Small talk (028)

## PracticeSetup (shared)
- `smallTalk?: boolean`. Allowed only for `behavioral`, `people-management`, `open-ended` (else 422, field `smallTalk`). Absent = off.

## TranscriptEntry (shared)
- `kind`: `question | follow-up | answer | closing | small-talk`.
- `question`: integer ≥ 0 or null.
- Rules: `answer` ⇔ speaker `you`; `closing` ⇔ question null; `small-talk` ⇒ speaker `interviewer` and question 0; question 0 ⇒ kind `small-talk` or `answer`.

## Live session warm-up state (server, in memory)
- `warming`: true from creation when `setup.smallTalk`, false once question 1 is asked.
- `replies`: small-talk replies so far (0..2).
- Transitions: open → (kind small-talk) → reply 1 → step `small-talk` → kind small-talk (reply 2 → step `small-talk-end` → kind question) or kind question. Kind question sets `asked = 1`, `warming = false`.

## session.md
- Front matter: `small_talk: true` when the setup had it (absent otherwise).
- Body: `## Small talk` section first, with `**Interviewer:**` / `**You:**` lines.

## Persona (content)
- Front matter `small_talk: <text>` optional → API `smallTalk?: string`.

## Small-talk rubric (content/rubrics/small-talk.yaml)
- Standard rubric file; id `small-talk`; dimensions `warmth`, `engagement`, `brevity`, `composure`.

## SmallTalkGrade (AI output)
- `dimensions: [{ id, score 1-5, comment }]` (≥1), `summary` (text), `tip` (text).

## Report smallTalk (API `smallTalk`, file `small_talk`)
- Rated: `{ rubric: {id,name}, rating: number (1.0-5.0, one decimal), dimensions: [{ id, name, score, comment }], summary (≤600), tip (≤300) }`.
- Failed: `{ failure: string }`.
- Absent when the session had no small-talk reply.

## Loop
- Request `smallTalk?: boolean`; file `small_talk?: boolean`; applies to round 1.
