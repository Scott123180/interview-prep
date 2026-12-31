---
id: design-post-search
title: Design search over social posts
category: system-design
subcategory: search
tracks: [ic]
levels: [staff, senior_staff, principal]
difficulty: hard
tags: [inverted-index, ranking, freshness]
why_asked: Tests inverted indexes, sharding strategy, freshness and permission-aware search, which many designs miss.
signals:
  - Builds an inverted index and chooses a sharding strategy
  - Indexes new posts quickly with a fresh index tier
  - Filters by privacy correctly and efficiently
  - Explains basic ranking signals
pitfalls:
  - Uses SQL LIKE queries
  - Applies privacy filtering after ranking a tiny result set
follow_ups:
  - How do you handle a post being deleted?
  - How do you search posts from friends only?
  - How would you add typo tolerance?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Design keyword search over posts on a social network with billions of posts, where new posts must be searchable within a minute and results respect privacy settings.

Cover indexing, querying, ranking and privacy filtering.
