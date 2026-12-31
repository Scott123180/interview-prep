---
id: design-proximity-friends
title: Design a nearby friends feature
category: system-design
subcategory: real-time
tracks: [ic]
levels: [staff, senior_staff]
difficulty: hard
tags: [geospatial, pub-sub, privacy]
why_asked: Combines high-frequency location updates with per-friend fan-out and privacy controls, a common real-time prompt.
signals:
  - Estimates update volume and limits update frequency
  - Uses pub-sub channels per user to reach friends
  - Computes distance only between friends, not all users
  - Respects opt-in, expiry and location precision
pitfalls:
  - Stores every location forever
  - Searches all users near a point instead of friends
follow_ups:
  - What if someone has 5,000 friends?
  - How do you protect exact location?
  - How do you save phone battery?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design an opt-in feature that shows which friends are within a few kilometers, updating as people move, for 100 million users.

Cover location updates, matching friends by distance and privacy.
