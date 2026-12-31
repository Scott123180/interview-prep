---
id: design-online-game-state
title: Design a multiplayer turn-based game backend
category: system-design
subcategory: real-time
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [game-state, matchmaking, consistency]
why_asked: A smaller real-time question that tests authoritative state, reconnection and fairness.
signals:
  - Keeps an authoritative game state on the server
  - Validates moves server-side
  - Handles reconnects with game clocks
  - Designs matchmaking queues with widening skill ranges
pitfalls:
  - Trusts clients to report moves and results
  - No plan for a player who disconnects
follow_ups:
  - How do you detect cheating?
  - How do you scale matchmaking at peak times?
  - Where do you store finished games?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
---
Design the backend for an online chess-style game: players get matched by skill, make moves in turn, can reconnect after dropping, and games are rated afterwards.

Cover matchmaking, game state and handling disconnects and cheating.
