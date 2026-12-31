---
id: design-webhooks
title: Design a webhook delivery system
category: system-design
subcategory: messaging
tracks: [ic]
levels: [senior, staff, senior_staff]
difficulty: medium
tags: [webhooks, retries, reliability]
why_asked: Webhooks combine at-least-once delivery, retries with backoff and isolation from unreliable third parties. A good test of practical reliability thinking.
signals:
  - Queues deliveries per customer endpoint
  - Retries with backoff and a dead-letter state
  - Signs payloads and supports idempotency keys
  - Isolates slow endpoints so they do not block others
  - Gives customers visibility and manual replay
pitfalls:
  - Calls customer endpoints synchronously in the request path
  - Unlimited retries that pile up
follow_ups:
  - Do you promise ordering? Why or why not?
  - How long do you keep retrying?
  - How do customers verify a webhook came from you?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
Your platform notifies customers' servers about events by calling their webhook URLs. Some customer endpoints are slow or down for hours.

Design delivery with retries, ordering expectations and protection for your own system.
