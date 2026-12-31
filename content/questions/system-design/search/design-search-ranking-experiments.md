---
id: design-search-ranking-experiments
title: Design experiments for search ranking
category: system-design
subcategory: search
tracks: [ic, em]
levels: [staff, senior_staff, senior_em, director]
difficulty: hard
tags: [experimentation, ranking, metrics]
why_asked: Tests experimentation infrastructure and metric design, a frequent architecture topic for senior leaders.
signals:
  - Assigns users to experiments consistently
  - Defines success metrics and guardrail metrics
  - Plans for statistical power and run time
  - Rolls out winners gradually with monitoring
pitfalls:
  - Measures only click-through
  - Changes experiments mid-run without resetting
follow_ups:
  - How do you run several experiments at once?
  - What if a model is better on average but worse for some users?
  - How do you prevent peeking at results?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
The search team wants to try new ranking models every week. Design the system to run ranking experiments safely and decide which model wins.

Cover traffic splitting, metrics, guardrails and rollout.
