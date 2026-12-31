---
id: design-chat-system
title: Design a chat messaging system
category: system-design
subcategory: messaging
tracks: [ic, em]
levels: [senior, staff, senior_staff, em, senior_em]
difficulty: medium
tags: [chat, delivery-guarantees, websockets]
why_asked: One of the most frequently reported design prompts. It tests persistent connections, ordering, delivery guarantees and multi-device sync.
signals:
  - Uses persistent connections with a plan for reconnects
  - Defines ordering per conversation and how it is enforced
  - Stores messages durably before acknowledging
  - Handles offline users with push and catch-up sync
  - Explains delivered and read receipts
pitfalls:
  - Global ordering across all chats
  - No plan for a user on several devices
follow_ups:
  - How do you route a message to the right server?
  - What changes for groups of 10,000?
  - How do you handle duplicate sends from a flaky network?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
---
Design one-to-one and small group chat for a mobile app with 50 million daily users. Messages must arrive in order, show delivered and read states, and sync across a person's devices.

Cover connections, message storage, ordering and offline delivery.
