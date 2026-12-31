---
id: design-object-storage
title: Design an object storage service
category: system-design
subcategory: storage
tracks: [ic]
levels: [staff, senior_staff, principal]
difficulty: hard
tags: [blob-storage, durability, erasure-coding]
why_asked: Object storage questions test separating metadata from data, durability through replication or erasure coding, and repairing failures.
signals:
  - Separates metadata from data nodes
  - Chooses replication or erasure coding with cost reasoning
  - Detects and repairs lost copies in the background
  - Supports large uploads in parts
pitfalls:
  - Stores file data in the metadata database
  - No plan for silent data corruption
follow_ups:
  - How do you list millions of objects quickly?
  - How do you move cold data to cheaper storage?
  - How do you verify data has not rotted?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
Design an internal service for storing files of any size, from small images to large backups, with very high durability and simple put and get operations.

Cover the metadata service, data placement, durability and cost.
