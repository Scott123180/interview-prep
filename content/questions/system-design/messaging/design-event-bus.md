---
id: design-event-bus
title: Design a company-wide event bus
category: system-design
subcategory: messaging
tracks: [ic, em]
levels: [staff, senior_staff, principal, senior_em, director]
difficulty: hard
tags: [pub-sub, schemas, platform]
why_asked: Event platforms are common staff-level and architecture questions. Interviewers look for guarantees, schema governance and operational isolation, not just "use Kafka".
signals:
  - States delivery guarantees and asks consumers to be idempotent
  - Introduces schema contracts and compatibility rules
  - Supports replay with retention limits
  - Isolates slow consumers
  - Considers ownership and governance of topics
pitfalls:
  - Names a product without explaining guarantees
  - No plan for schema changes breaking consumers
follow_ups:
  - How do you delete a user's data from the event history?
  - What happens when a consumer is down for a day?
  - Who approves a new event type?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
---
Teams want to publish domain events, such as order placed or user deleted, for other teams to consume. Design the shared event platform.

Cover delivery guarantees, schemas and their evolution, replay, and how you keep one bad consumer from hurting others.
