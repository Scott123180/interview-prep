---
id: design-wallet-ledger
title: Design a digital wallet ledger
category: system-design
subcategory: transactions
tracks: [ic]
levels: [staff, senior_staff, principal]
difficulty: hard
tags: [ledger, consistency, auditing]
why_asked: Tests strong consistency where it matters, double-entry bookkeeping and auditability.
signals:
  - Uses double-entry entries that always balance
  - Makes transfers atomic and idempotent
  - Derives balances from entries with snapshots
  - Keeps an immutable audit trail
pitfalls:
  - Updates two balances in separate transactions
  - Allows editing past entries
follow_ups:
  - How do you handle transfers across database shards?
  - How do you correct a mistaken transfer?
  - How do you scale balance reads?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Users hold balances in an app wallet and send money to each other instantly. Balances must never go negative and every movement must be auditable.

Design the ledger, transfers and balance reads.
