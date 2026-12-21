---
id: coding-two-payments
title: Find two payments that add up to a refund
category: coding
subcategory: arrays-strings
tracks: [ic, em]
levels: [senior, em]
difficulty: easy
tags: [arrays, hash-map]
signals:
  - "Starts with a brute-force O(n^2) solution and states its cost"
  - Improves to O(n) with a hash map of amounts already seen
  - Handles two equal payments and the no-solution case
  - Explains the time and space trade-off
  - Writes a few small tests
follow_ups:
  - What if you need every pair, not just one?
  - What if the list is already sorted?
  - What if the refund is made of three payments?
  - What if the list doesn't fit in memory?
---
You are given a list of payment amounts in cents and a refund amount. Return the indices of two different payments that add up exactly to the refund, or an empty result if there are none.

```
payments = [1250, 399, 5000, 850, 2100], refund = 2100  ->  [0, 3]
```

Start with any correct solution, then make it run in linear time.
