---
id: design-collab-doc-editing
title: Design collaborative document editing
category: system-design
subcategory: real-time
tracks: [ic]
levels: [staff, senior_staff, principal]
difficulty: hard
tags: [crdt, operational-transform, sync]
why_asked: A demanding question about concurrency control. Interviewers look for understanding of operational transformation or CRDTs and the practical storage and sync design around them.
signals:
  - Explains a merge approach such as OT or CRDTs and its trade-offs
  - Routes a document's edits through one coordinator or handles peer merging
  - Stores snapshots plus operation logs
  - Handles offline edits and reconnection
pitfalls:
  - Last write wins at the document level
  - Hand-waves conflict resolution
follow_ups:
  - How do you show version history?
  - How big can an operation log get?
  - How do comments anchored to text survive edits?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design the editing engine for a shared document editor where several people type in the same paragraph at once, including while briefly offline.

Cover how concurrent edits merge, how documents are stored and how clients sync.
