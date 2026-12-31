---
id: coding-count-change-ways
title: Ways to make an amount from coin types
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [dp, knapsack, counting]
why_asked: The unbounded-knapsack counting DP; the classic trap is counting orders instead of combinations by putting the loops the wrong way round.
signals:
  - Loops over coins outside and amounts inside, so each combination counts once
  - Uses ways[0] = 1
  - States O(coins · amount)
  - Uses 64-bit counts
pitfalls:
  - Swaps the loops and counts permutations
  - Forgets ways[0] = 1
follow_ups:
  - Count ordered sequences instead.
  - Each coin can be used once.
references:
  - title: Change-making problem
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Change-making_problem
    accessed: 2026-12-31
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
coding:
  signature: "changeWays(amount: int, coins: int[]) -> long"
  todo: "Return the number of combinations of coins that sum to amount."
  examples:
    - { args: [5, [1, 2, 5]], expected: 4 }
    - { args: [3, [2]], expected: 0 }
  hidden:
    - { name: "zero amount", args: [0, [7]], expected: 1 }
    - { name: "one coin type", args: [10, [10]], expected: 1 }
    - { name: "ones only", args: [4, [1]], expected: 1 }
    - { args: [10, [2, 5, 3, 6]], expected: 5 }
    - { name: "large amount", args: [500, [1, 2, 5, 10, 20, 50, 100, 200]], expected: 6295434 }
    - { name: "many ways", args: [1000, [3, 7, 11, 13]], expected: 58374 }
  constraints:
    - "0 ≤ amount ≤ 5000"
    - "1 ≤ len(coins) ≤ 300"
    - "1 ≤ coins[i] ≤ 5000"
  hints:
    - "If you add coin types one at a time, how does a new type change the number of ways for each amount?"
    - "ways[a] counts combinations for amount a using the coin types so far. With a new coin c, ways[a] += ways[a - c], going up from c."
    - "ways = [1] + [0] * amount; for c in coins: for a in range(c, amount + 1): ways[a] += ways[a - c]; return ways[amount]"
  complexity: { time: "O(coins · amount)", space: "O(amount)" }
---
Given an amount and distinct coin values (unlimited coins of each), return the number of different combinations of coins that add up to the amount. Order does not matter.

```
amount = 5
coins  = [1, 2, 5]
->  4

amount = 3
coins  = [2]
->  0
```
