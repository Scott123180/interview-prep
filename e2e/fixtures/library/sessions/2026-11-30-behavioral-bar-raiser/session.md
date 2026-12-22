---
id: 2026-11-30-behavioral-bar-raiser
started: 2026-11-30T17:00:00.000Z
ended: 2026-11-30T17:24:00.000Z
status: completed
type: behavioral
level: senior_em
persona: bar-raiser
pushback: high
feedback: end
length: { questions: 3 }
source: { kind: category, subcategory: ownership }
ai: { provider: claude, model: claude-opus-5-5, effort: low }
paused_ms: 0
questions: [behavioral-led-incident, behavioral-outside-your-area]
---
# Behavioral mock interview

## Question 1 · Leading a production incident

**Interviewer:** Tell me about a production incident you led.

**You:** Our checkout service went down on a Friday evening. I jumped in and started looking at the logs myself, and eventually we found a bad config change and rolled it back.

**Interviewer (follow-up):** Who was coordinating while you were in the logs?

**You:** Honestly, nobody. People were waiting for me. Things got sorted out in the end.

## Question 2 · Owning a problem outside your area

**Interviewer:** Tell me about a time you owned a problem outside your area.

**You:** The data team's nightly export kept failing and blocking our reports, so I wrote a retry script for them and handed it over.

## Closing

**Interviewer:** That is all from me. Thank you.
