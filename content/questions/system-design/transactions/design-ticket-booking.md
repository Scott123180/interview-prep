---
id: design-ticket-booking
title: Design event ticket booking
category: system-design
subcategory: transactions
tracks: [ic, em]
levels: [senior, staff, senior_staff, em, senior_em]
difficulty: medium
tags: [inventory, contention, holds]
why_asked: A frequently reported prompt that tests contention on scarce inventory, temporary holds and fairness under extreme spikes.
signals:
  - Holds seats with expiry during checkout
  - Prevents double booking with transactions or conditional writes
  - Uses a waiting room or queue for the rush
  - Separates browsing from booking load
pitfalls:
  - Checks availability and books in two unprotected steps
  - Lets the whole site fall over at sale time
follow_ups:
  - How long should a hold last?
  - How do you stop bots buying everything?
  - What happens if payment fails after a hold?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
Design ticket sales for concerts with assigned seats. For popular shows, 500,000 people arrive at the moment sales open for 50,000 seats.

Cover seat holds, checkout, preventing double booking and handling the rush.
