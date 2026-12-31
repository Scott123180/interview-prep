---
id: design-distributed-cache
title: Design a distributed cache
category: system-design
subcategory: storage
tracks: [ic, em]
levels: [senior, staff, senior_staff, em]
difficulty: medium
tags: [caching, eviction, consistency]
why_asked: Caching is everywhere and easy to get subtly wrong. Interviewers look at invalidation strategy, stampede protection and failure modes.
signals:
  - Picks a caching pattern such as cache-aside and explains it
  - Has a clear invalidation strategy for price changes
  - Protects against stampedes and hot keys
  - Plans for cache node failure without overloading the database
pitfalls:
  - Ignores stale data after updates
  - Assumes the cache never fails
follow_ups:
  - What if a price must never be stale?
  - How do you warm a cold cache?
  - How do you handle one very hot key?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
---
Many services read the same product and pricing data from a slow database. Design a shared cache layer that cuts database load by 90 percent.

Cover what gets cached, how entries are invalidated when prices change, and what happens when the cache fails.
