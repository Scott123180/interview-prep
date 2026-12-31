---
id: design-flash-sale
title: Design a flash sale
category: system-design
subcategory: transactions
tracks: [ic, em]
levels: [senior, staff, em, senior_em, director]
difficulty: medium
tags: [inventory, spikes, queues]
why_asked: Tests inventory accuracy under extreme concurrency and protecting the rest of the system from a spike.
signals:
  - Reserves inventory atomically
  - Throttles or queues buyers before checkout
  - Isolates the sale from normal shopping traffic
  - Handles abandoned reservations
pitfalls:
  - Reads stock then decrements in separate steps
  - Lets the spike reach every backend service
follow_ups:
  - How do you limit one unit per customer?
  - What do people see after stock runs out?
  - How do you rehearse for noon?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
An online store sells 10,000 units of a product at a deep discount at noon, and expects a million shoppers to try at once.

Design how orders are accepted fairly without overselling or taking down the store.
