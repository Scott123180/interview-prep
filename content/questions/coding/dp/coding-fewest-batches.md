---
id: coding-fewest-batches
title: Fewest API calls to fetch exactly N items
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff]
difficulty: hard
tags: [dynamic-programming]
signals:
  - Shows why the greedy approach fails, with a counterexample
  - Defines the subproblem and the recurrence clearly
  - Writes a bottom-up solution in O(N x k) time and O(N) space
  - "Handles impossible targets and N = 0"
  - Can reconstruct which batches were used
follow_ups:
  - How do you return the actual batches?
  - What if each batch size has a different cost?
  - What if N is a billion?
  - How would you count the number of different ways instead?
---
An API returns items in fixed batch sizes, for example 1, 5, 12 and 25 items per call. Each call returns exactly one batch. Given a target N, return the fewest calls needed to fetch exactly N items, or -1 if it cannot be done.

```
sizes = [1, 5, 12, 25], N = 29  ->  3    (12 + 12 + 5)
sizes = [5, 12],        N = 7   ->  -1
```

Always taking the biggest batch first does not work: for N = 29 it needs five calls.
