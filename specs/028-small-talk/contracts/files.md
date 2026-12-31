# File contracts: Small talk (028)

## sessions/<id>/session.md
```markdown
---
id: 2026-12-30-behavioral-hiring-manager
...
small_talk: true
---
# Behavioral mock interview

## Small talk

**Interviewer:** Hi, thanks for making the time. How has your week been?

**You:** Busy but good, thanks. How about yours?

## Question 1 · Disagreeing with your manager

**Interviewer:** Glad to hear it. Let's get started: tell me about a time you disagreed with your manager.
```
`## Small talk` may only be the first section. Files without it read as before.

## sessions/<id>/feedback.md (front matter)
```yaml
small_talk:
  rubric: { id: small-talk, name: Small talk }
  rating: 3.8
  dimensions:
    - { id: warmth, name: Warmth and rapport, score: 4, comment: Friendly and natural. }
  summary: Easy and friendly; you asked back.
  tip: Keep it to one or two sentences, then let the interviewer move on.
```
or `small_talk: { failure: "The grader did not answer in time." }`. The readable body gains a `## Small talk` section.

## personas/*.md
Optional `small_talk: <one line>` in front matter.

## loops/<id>.yaml
Optional `small_talk: true`.

## content/rubrics/small-talk.yaml
Rubric file format (007); never chosen as a session's main rubric.
