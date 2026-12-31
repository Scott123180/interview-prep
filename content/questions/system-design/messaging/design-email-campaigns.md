---
id: design-email-campaigns
title: Design a bulk email sender
category: system-design
subcategory: messaging
tracks: [ic, em]
levels: [senior, staff, em]
difficulty: medium
tags: [queues, rate-limiting, third-party]
why_asked: Tests queue-based fan-out, respecting external limits, retries and correctness around unsubscribes.
signals:
  - Splits the campaign into batches on a queue
  - Throttles per provider and fails over between them
  - Checks unsubscribes close to send time
  - Retries safely without sending duplicates
  - Tracks bounces and feedback
pitfalls:
  - Sends from one process in a loop
  - Checks unsubscribes only at campaign start
follow_ups:
  - How do you pause a campaign halfway?
  - How do you avoid sending someone the same email twice?
  - How do you know a provider is degrading?
references:
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Marketing sends campaigns to up to 30 million recipients at a time, through two outside email providers with their own rate limits. Unsubscribes must take effect within minutes.

Design the sending pipeline.
