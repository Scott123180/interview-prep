---
id: design-follow-graph
title: Design the follow graph
category: system-design
subcategory: feeds-social
tracks: [ic, em]
levels: [staff, senior_staff, principal, senior_em]
difficulty: hard
tags: [graph, storage, recommendations]
why_asked: Graph data at scale stresses partitioning and query patterns. Interviewers look for practical choices rather than a generic graph database answer.
signals:
  - Stores both directions of edges for fast lookups
  - Partitions by user and handles very large accounts
  - Computes suggestions offline
  - Handles blocks and privacy
pitfalls:
  - Answers with a graph database and no access patterns
  - Live multi-hop queries at request time
follow_ups:
  - How do you count followers for a huge account?
  - How do blocks affect every query?
  - How do you compute mutual friends quickly?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
---
Design storage and APIs for who-follows-whom on a social network with a billion accounts, including follower lists, mutual friends and people-you-may-know suggestions.

Cover data model, partitioning and the queries you support.
