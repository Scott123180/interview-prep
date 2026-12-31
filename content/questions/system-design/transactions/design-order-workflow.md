---
id: design-order-workflow
title: Design order processing across services
category: system-design
subcategory: transactions
tracks: [ic, em]
levels: [staff, senior_staff, senior_em, director]
difficulty: hard
tags: [sagas, workflows, distributed-transactions]
why_asked: Distributed workflows test sagas, compensation and observability across team boundaries, a frequent architecture topic.
signals:
  - Uses a saga with explicit compensation steps
  - Chooses orchestration or choreography with reasons
  - Makes every step idempotent
  - Makes order state visible to support and customers
pitfalls:
  - Assumes a distributed transaction across all services
  - No plan for a step that fails after others succeeded
follow_ups:
  - What if compensation also fails?
  - How do you trace one order end to end?
  - Who owns the orchestrator?
references:
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
Placing an order touches payment, inventory, shipping and notifications, each owned by a different team and service.

Design how an order moves through these steps reliably, including what happens when one step fails halfway.
