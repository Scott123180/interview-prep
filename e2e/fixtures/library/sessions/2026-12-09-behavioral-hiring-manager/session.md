---
id: 2026-12-09-behavioral-hiring-manager
started: 2026-12-09T16:00:00.000Z
ended: 2026-12-09T16:28:30.000Z
status: completed
type: behavioral
level: senior_em
persona: hiring-manager
pushback: medium
feedback: end
length: { questions: 3 }
source: { kind: category }
ai: { provider: claude, model: claude-opus-5-5, effort: low }
paused_ms: 30000
questions: [behavioral-led-incident, behavioral-unclear-requirements]
role: northwind-robotics-senior-em-autonomy-platform
round: Hiring manager
answer_by: push-to-talk
delivery:
  - answer: 1
    seconds: 21.4
    words: 41
    wpm: 115
    fillers: { total: 0, counts: {} }
    pauses: { count: 0, longest: 0 }
    audio: audio/answer-1.wav
time_to_start:
  - answer: 1
    seconds: 2.4
  - answer: 2
    seconds: 6.1
  - answer: 3
    seconds: 1.8
---
# Behavioral mock interview

## Question 1 · Leading a production incident

**Interviewer:** Tell me about a production incident you led.

**You:** During a canary rollout our payment error rate jumped to 4 percent. I made Priya incident lead, took communications myself and posted updates every 15 minutes. We rolled back in 22 minutes.

**Interviewer (follow-up):** What changed afterwards?

**You:** I ran the blameless review and we added an automatic rollback when the canary error rate passes 1 percent. We have not had a repeat in six months.

## Question 2 · Delivering with unclear requirements

**Interviewer:** Tell me about delivering with unclear requirements.

**You:** Product asked for a partner dashboard with no spec, so we shipped a thin first version in two weeks and let three partners shape the rest.

## Closing

**Interviewer:** Great, thanks for your time today.
