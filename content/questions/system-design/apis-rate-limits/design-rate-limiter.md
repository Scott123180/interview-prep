---
id: design-rate-limiter
title: Design a rate limiter
category: system-design
subcategory: apis-rate-limits
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [rate-limiting, api, distributed]
why_asked: A compact question that covers algorithms, distributed state and trade-offs between accuracy and latency. It is one of the most frequently reported design prompts.
signals:
  - Compares algorithms (fixed window, sliding window, token bucket) and picks one with reasons
  - Keeps shared counters in a fast store with little per-request overhead
  - Decides whether to fail open or closed when the counter store is down, and justifies it
  - "Returns clear responses: status 429, Retry-After and limit headers"
  - Addresses accuracy versus latency across two regions
pitfalls:
  - Picks an algorithm without explaining the trade-off
  - Ignores multi-region counting
follow_ups:
  - How do you handle a customer who bursts right at a window boundary?
  - What happens if the counter store goes down?
  - How would you support different limits per endpoint?
  - How do you keep limits roughly right across two regions?
references:
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design a rate limiter for a public API. Each customer has a limit, for example 1,000 requests per minute, and the API runs on many servers in two regions.
