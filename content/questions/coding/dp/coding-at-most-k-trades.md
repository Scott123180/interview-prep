---
id: coding-at-most-k-trades
title: Best profit with at most k trades
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [dp, state-machine]
why_asked: A state-machine DP (holding or not, trades used); it tests defining states before writing a recurrence.
signals:
  - Defines buy[t] and sell[t] states for t trades
  - Updates them in the right order per day
  - Treats k ≥ n/2 as unlimited trades
  - O(n · k) time, O(k) space
pitfalls:
  - Greedily takes the k largest rises, which can overlap
  - Updates states in an order that uses a day twice
follow_ups:
  - Each trade has a fee.
  - You must wait a day after selling.
references:
  - title: Dynamic programming
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Dynamic_programming
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "bestTrades(prices: int[], k: int) -> int"
  todo: "Return the most profit from at most k buy-then-sell trades (no overlaps)."
  examples:
    - { args: [[2, 4, 1], 2], expected: 2 }
    - { args: [[3, 2, 6, 5, 0, 3], 2], expected: 7 }
  hidden:
    - { name: "no trades", args: [[1, 5], 0], expected: 0 }
    - { name: "one day", args: [[5], 3], expected: 0 }
    - { name: "falling prices", args: [[5, 4, 3, 2], 2], expected: 0 }
    - { name: "one trade best", args: [[1, 2, 3, 4, 5], 1], expected: 4 }
    - { name: "unlimited enough", args: [[1, 3, 1, 3, 1, 3], 10], expected: 6 }
    - { args: [[3, 3, 5, 0, 0, 3, 1, 4], 2], expected: 6 }
    - { name: "long history", args: [[145, 24, 968, 44, 617, 45, 707, 320, 340, 660, 460, 516, 220, 885, 797, 344, 943, 447, 152, 160, 499, 826, 170, 146, 673, 142, 229, 118, 170, 992, 620, 888, 104, 329, 459, 915, 49, 426, 403, 781, 745, 428, 369, 185, 665, 33, 766, 364, 386, 928, 484, 213, 812, 266, 239, 183, 607, 635, 458, 415, 780, 145, 0, 727, 13, 587, 709, 652, 338, 484, 575, 177, 349, 715, 638, 880, 72, 681, 269, 858, 68, 676, 413, 623, 0, 975, 169, 17, 38, 480, 677, 207, 557, 709, 945, 195, 938, 766, 690, 800], 5], expected: 4690 }
  constraints:
    - "0 ≤ k ≤ 100"
    - "1 ≤ len(prices) ≤ 1000"
    - "0 ≤ prices[i] ≤ 1000"
  hints:
    - "On any day you are either holding a share or not, and have used some number of trades. What is the best cash for each state?"
    - "Keep buy[t] = best cash while holding during trade t, and sell[t] = best cash after completing t trades. Each day: buy[t] = max(buy[t], sell[t - 1] - price); sell[t] = max(sell[t], buy[t] + price)."
    - "buy = [-inf] * (k + 1); sell = [0] * (k + 1); for p in prices: for t in 1..k: buy[t] = max(buy[t], sell[t - 1] - p); sell[t] = max(sell[t], buy[t] + p); return sell[k]"
    - "When k ≥ n / 2 the limit cannot bind: add up every rise instead."
  complexity: { time: "O(n · k)", space: "O(k)" }
---
Given daily prices of a share and k, return the most profit from at most k trades, where a trade is buying one share and later selling it, and you hold at most one share at a time.

```
prices = [2, 4, 1]
k      = 2
->  2

prices = [3, 2, 6, 5, 0, 3]
k      = 2
->  7
```
