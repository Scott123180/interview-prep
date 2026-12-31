---
id: design-multi-region
title: Take a service multi-region
category: system-design
subcategory: reliability-ops
tracks: [ic, em]
levels: [staff, senior_staff, principal, senior_em, director, sr_director]
difficulty: hard
tags: [multi-region, failover, replication]
why_asked: A common architecture question for senior engineers and leaders. It tests replication, data consistency, traffic routing and the real cost of resilience.
signals:
  - Clarifies recovery time and data loss targets first
  - Chooses active-active or active-passive with reasons
  - Handles data replication and write conflicts
  - Plans and rehearses failover
  - Estimates cost and complexity
pitfalls:
  - Ignores data and only duplicates stateless servers
  - Never tests failover
follow_ups:
  - What data can you afford to lose?
  - How do you route users during failover?
  - How often would you run a failover drill?
references:
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
Your main product runs in one cloud region. Leadership wants it to survive a full region outage with less than five minutes of downtime.

Design the move to multiple regions and explain the trade-offs.
