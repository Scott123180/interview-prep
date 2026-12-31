---
id: design-schema-evolution
title: Evolve a database schema without downtime
category: system-design
subcategory: storage
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: medium
tags: [migrations, zero-downtime, databases]
why_asked: Real systems spend most of their life being changed. Interviewers want to see safe, staged migrations with backward compatibility and rollback.
signals:
  - Uses expand-and-contract steps
  - Keeps old and new code working during the change
  - Backfills in throttled batches
  - Has verification and rollback at each step
pitfalls:
  - One big migration with a lock
  - No plan for code that reads the old column
follow_ups:
  - How do you know the backfill is correct?
  - What if the new index slows writes?
  - How long would this take end to end?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: The Software Engineer's Guidebook
    author: Gergely Orosz
    year: 2023
---
A busy orders table with two billion rows needs a column split into two and a new index. The service cannot go down.

Walk through how you would plan and run the change safely.
