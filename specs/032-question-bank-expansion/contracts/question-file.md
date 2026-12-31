# Contract: question file additions

```markdown
---
id: behavioral-feedback-changed-you
title: Feedback that changed how you work
category: behavioral
subcategory: growth
tracks: [em, ic]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [feedback, self-awareness]
why_asked: Interviewers want to see whether you can hear criticism, act on it and show the change.
signals:
  - Names specific feedback and who gave it
pitfalls:
  - Picks praise disguised as criticism
follow_ups:
  - How did you check the change stuck?
references:
  - title: Thanks for the Feedback
    author: Douglas Stone and Sheila Heen
    publisher: Viking
    year: 2014
  - title: How software engineering behavioral interviews are evaluated at Meta
    author: Lior Neu-ner
    publisher: interviewing.io
    url: https://interviewing.io/blog/how-software-engineering-behavioral-interviews-are-evaluated-meta
    accessed: 2026-12-31
---
Tell me about feedback that changed how you work.
```

`GET /api/questions/:id` returns `whyAsked`, `pitfalls`, `references`; `GET /api/questions` does not.
