---
id: design-likes-counter
title: Design like counts at scale
category: system-design
subcategory: feeds-social
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [counters, hot-keys, consistency]
why_asked: Tests hot keys, sharded counters and choosing where eventual consistency is acceptable.
signals:
  - Stores who liked what separately from the count
  - Uses sharded or batched counters for hot posts
  - Accepts approximate counts with eventual correction
  - Keeps a user's own like state accurate
pitfalls:
  - Increments one row per like under heavy contention
  - Shows a user their own like as missing
follow_ups:
  - How do you handle unlike?
  - How would you show who liked a post?
  - How do you rebuild counts if they drift?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
---
Every post shows a like count and whether you liked it. Popular posts get hundreds of thousands of likes per minute.

Design how likes are recorded and counts are served.
