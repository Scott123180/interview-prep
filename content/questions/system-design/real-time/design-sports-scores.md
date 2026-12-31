---
id: design-sports-scores
title: Design live sports score updates
category: system-design
subcategory: real-time
tracks: [ic, em]
levels: [senior, em, senior_em, director]
difficulty: easy
tags: [push, caching, spikes]
why_asked: A friendly real-time question that tests choosing push versus polling, caching and planning for predictable spikes.
signals:
  - Compares polling, long polling and push with reasons
  - Uses a CDN or cache for match state
  - Plans capacity for known big events
  - Handles corrections to scores
pitfalls:
  - Opens a database query per client per second
  - Ignores the spike at the moment of a goal
follow_ups:
  - How do you send push notifications for followed teams?
  - What if the data provider sends a wrong score?
  - How do you load test for the final?
references:
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
A sports app shows live scores for thousands of matches. During big finals, 20 million people have the app open and expect updates within seconds of a goal.

Design how updates flow from the data provider to the phones.
