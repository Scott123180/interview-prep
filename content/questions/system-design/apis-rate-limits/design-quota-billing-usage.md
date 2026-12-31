---
id: design-quota-billing-usage
title: Design usage metering for an API product
category: system-design
subcategory: apis-rate-limits
tracks: [ic, em]
levels: [staff, senior_staff, em, senior_em]
difficulty: hard
tags: [metering, billing, accuracy]
why_asked: Metering mixes real-time counting with financial accuracy, a good test of where approximation is fine and where it is not.
signals:
  - Separates fast approximate counters from the billing record
  - Makes usage events durable and deduplicated
  - Aggregates in stages and reconciles
  - Supports audits and disputes
pitfalls:
  - Bills from in-memory counters
  - No idempotency on usage events
follow_ups:
  - What if a server loses its counts?
  - How do you show usage that matches the invoice?
  - How do you handle a late correction?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Customers pay per API call. Design how you count usage across many servers, show customers near-real-time usage and produce accurate monthly invoices.

Cover counting, aggregation, correctness and disputes.
