---
id: design-rate-limiter
title: Design a rate limiter
category: system-design
subcategory: apis-rate-limits
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [rate-limiting, api, distributed]
signals:
  - Compares algorithms (fixed window, sliding window, token bucket) and picks one with reasons
  - Keeps shared counters in a fast store with little per-request overhead
  - Decides whether to fail open or closed when the counter store is down, and justifies it
  - "Returns clear responses: status 429, Retry-After and limit headers"
  - Addresses accuracy versus latency across two regions
follow_ups:
  - How do you handle a customer who bursts right at a window boundary?
  - What happens if the counter store goes down?
  - How would you support different limits per endpoint?
  - How do you keep limits roughly right across two regions?
---
Design a rate limiter for a public API. Each customer has a limit, for example 1,000 requests per minute, and the API runs on many servers in two regions.
