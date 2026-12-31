---
id: design-notification-service
title: Design a notification service
category: system-design
subcategory: messaging
tracks: [ic, em]
levels: [senior, staff, em]
difficulty: medium
tags: [messaging, queues, fan-out]
why_asked: A common platform question that tests fan-out, user preferences, rate limits and delivery guarantees across third-party channels.
signals:
  - Clarifies channels, latency per channel and delivery guarantees first
  - Puts a queue between the API and per-channel workers that scale independently
  - Uses idempotency keys to prevent duplicate sends
  - Checks preferences, quiet hours and rate limits before sending
  - Handles provider failures with retries, backoff and a dead-letter queue, and tracks delivery status
pitfalls:
  - Sends synchronously from the caller's request
  - No deduplication so users get the same message twice
follow_ups:
  - How do you stop a campaign halfway through?
  - Where do user preferences live, and how fresh must they be?
  - How do you keep one team's bulk send from delaying another team's password-reset email?
  - How would you measure delivery success?
references:
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design a notification service that other teams call to send push, email and in-app notifications. It must respect each user's preferences and quiet hours, never send duplicates, and cope with a marketing campaign that targets 50 million users at once.
