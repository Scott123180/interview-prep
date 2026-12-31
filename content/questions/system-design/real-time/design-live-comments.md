---
id: design-live-comments
title: Design live comments for streaming video
category: system-design
subcategory: real-time
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: medium
tags: [fan-out, websockets, broadcast]
why_asked: Tests large fan-out with low latency and the judgment to sample or batch instead of delivering everything to everyone.
signals:
  - Separates posting from broadcasting
  - Fans out through a tree of connection servers
  - Batches or samples comments for huge streams
  - Handles moderation and late joiners
pitfalls:
  - One server holding all connections
  - Sends every comment to every viewer at peak
follow_ups:
  - How do you remove a comment that was already sent?
  - What does a viewer who joins late see?
  - How do you test this at peak load?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
During popular live streams, up to two million viewers watch at once and thousands post comments per second. Every viewer should see new comments within a couple of seconds.

Design how comments are posted, stored and delivered.
