---
id: design-leaderboard
title: Design a real-time game leaderboard
category: system-design
subcategory: real-time
tracks: [ic, em]
levels: [senior, staff, em]
difficulty: easy
tags: [sorted-sets, ranking, caching]
why_asked: A compact question that tests ranking data structures, computing one player's rank cheaply and sharding a hot sorted set.
signals:
  - Uses a sorted structure for ranks with clear update rules
  - Computes a single player's rank without scanning everyone
  - Handles friends' boards separately from the global one
  - Resets seasons and guards against fake scores
pitfalls:
  - Sorts all players in a database query per request
  - Trusts scores sent by the client
follow_ups:
  - How do you shard the leaderboard if it grows tenfold?
  - How do you handle ties?
  - How do you archive last season?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
A mobile game with 20 million daily players shows a global top 100, each player's own rank, and friends' ranks, all updated as matches finish.

Design the scoring and leaderboard system.
