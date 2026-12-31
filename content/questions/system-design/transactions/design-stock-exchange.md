---
id: design-stock-exchange
title: Design an order matching engine
category: system-design
subcategory: transactions
tracks: [ic]
levels: [senior_staff, principal]
difficulty: hard
tags: [low-latency, ordering, matching]
why_asked: A specialist but often-cited question that tests deterministic sequencing, in-memory state with recovery and fairness.
signals:
  - Sequences all orders through one ordered log per instrument
  - Keeps the order book in memory and rebuilds from the log
  - Explains price-time priority
  - Publishes market data without slowing matching
pitfalls:
  - Uses a database transaction per order on the hot path
  - Ignores fairness in ordering
follow_ups:
  - How do you recover after a crash?
  - How do you handle a burst of cancellations?
  - How do you keep a hot standby in sync?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
Design the core of a trading venue that accepts buy and sell orders, matches them fairly by price and time, and publishes trades, with latency in the microseconds.

Cover the order book, sequencing, recovery and market data.
