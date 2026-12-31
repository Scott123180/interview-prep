---
id: design-key-value-store
title: Design a distributed key-value store
category: system-design
subcategory: storage
tracks: [ic]
levels: [staff, senior_staff, principal]
difficulty: hard
tags: [replication, partitioning, consistency]
why_asked: A deep question on distributed systems fundamentals. Interviewers probe partitioning, replication, quorum trade-offs and failure handling, and whether you can explain consistency in terms clients understand.
signals:
  - Uses consistent hashing or similar and explains rebalancing
  - Chooses a replication scheme and quorum settings with reasons
  - Explains behavior during node and zone failures
  - Describes conflict handling for concurrent writes
  - States the consistency guarantee clearly for clients
pitfalls:
  - Promises strong consistency and full availability during partitions
  - Ignores how data moves when nodes join or leave
follow_ups:
  - What happens if two clients write the same key at once?
  - How do you add capacity without downtime?
  - How would clients choose stronger consistency for some keys?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
---
Design a distributed key-value store that other teams use for session data and user settings. It must keep working when a node or an availability zone fails.

Cover partitioning, replication, how reads and writes behave during failures, and the consistency you offer.
