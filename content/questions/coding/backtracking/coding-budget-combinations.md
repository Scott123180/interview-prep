---
id: coding-budget-combinations
title: Ways to spend a budget exactly
category: coding
subcategory: backtracking
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [backtracking, combinations, pruning]
why_asked: "Combination sum with unlimited reuse: it tests avoiding duplicate combinations by only moving forward and pruning once over budget."
signals:
  - Recurses from the current index so each combination appears once
  - Allows reusing an item by not advancing the index
  - Sorts and stops early once a price exceeds what is left
  - Explains the exponential output bound
pitfalls:
  - Produces the same combination in several orders
  - Does not allow repeats
  - Keeps searching after going over budget
follow_ups:
  - Each item can be used once. What changes?
  - Only count the ways. Can you do it faster?
references:
  - title: Backtracking
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Backtracking
    accessed: 2026-12-31
  - title: Subset sum problem
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Subset_sum_problem
    accessed: 2026-12-31
coding:
  signature: "budgetCombos(prices: int[], budget: int) -> int[][]"
  todo: "Return every multiset of prices (non-decreasing lists) that sums to budget."
  compare: unordered
  examples:
    - { args: [[2, 3, 6, 7], 7], expected: [[2, 2, 3], [7]] }
    - { args: [[2, 3, 5], 8], expected: [[2, 2, 2, 2], [2, 3, 3], [3, 5]] }
  hidden:
    - { name: "no way", args: [[2], 1], expected: [] }
    - { name: "one item fits", args: [[1], 3], expected: [[1, 1, 1]] }
    - { name: "unsorted prices", args: [[5, 2], 9], expected: [[2, 2, 5]] }
    - { name: "large prices", args: [[8, 9], 7], expected: [] }
    - { args: [[2, 4, 6, 8], 12], expected: [[2, 2, 2, 2, 2, 2], [2, 2, 2, 2, 4], [2, 2, 2, 6], [2, 2, 4, 4], [2, 2, 8], [2, 4, 6], [4, 4, 4], [4, 8], [6, 6]] }
    - { name: "many ways", args: [[2, 3, 5, 7, 11], 30], expected: [[2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3], [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 5], [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 7], [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 5, 5], [2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3], [2, 2, 2, 2, 2, 2, 2, 2, 2, 5, 7], [2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 5], [2, 2, 2, 2, 2, 2, 2, 2, 3, 11], [2, 2, 2, 2, 2, 2, 2, 2, 7, 7], [2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 7], [2, 2, 2, 2, 2, 2, 2, 3, 3, 5, 5], [2, 2, 2, 2, 2, 2, 2, 5, 11], [2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3], [2, 2, 2, 2, 2, 2, 3, 3, 5, 7], [2, 2, 2, 2, 2, 2, 3, 5, 5, 5], [2, 2, 2, 2, 2, 2, 7, 11], [2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 5], [2, 2, 2, 2, 2, 3, 3, 3, 11], [2, 2, 2, 2, 2, 3, 3, 7, 7], [2, 2, 2, 2, 2, 3, 5, 5, 7], [2, 2, 2, 2, 2, 5, 5, 5, 5], [2, 2, 2, 2, 3, 3, 3, 3, 3, 7], [2, 2, 2, 2, 3, 3, 3, 3, 5, 5], [2, 2, 2, 2, 3, 3, 5, 11], [2, 2, 2, 2, 3, 5, 7, 7], [2, 2, 2, 2, 5, 5, 5, 7], [2, 2, 2, 2, 11, 11], [2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3], [2, 2, 2, 3, 3, 3, 3, 5, 7], [2, 2, 2, 3, 3, 3, 5, 5, 5], [2, 2, 2, 3, 3, 7, 11], [2, 2, 2, 3, 5, 5, 11], [2, 2, 2, 3, 7, 7, 7], [2, 2, 2, 5, 5, 7, 7], [2, 2, 3, 3, 3, 3, 3, 3, 3, 5], [2, 2, 3, 3, 3, 3, 3, 11], [2, 2, 3, 3, 3, 3, 7, 7], [2, 2, 3, 3, 3, 5, 5, 7], [2, 2, 3, 3, 5, 5, 5, 5], [2, 2, 3, 5, 7, 11], [2, 2, 5, 5, 5, 11], [2, 2, 5, 7, 7, 7], [2, 3, 3, 3, 3, 3, 3, 3, 7], [2, 3, 3, 3, 3, 3, 3, 5, 5], [2, 3, 3, 3, 3, 5, 11], [2, 3, 3, 3, 5, 7, 7], [2, 3, 3, 5, 5, 5, 7], [2, 3, 3, 11, 11], [2, 3, 5, 5, 5, 5, 5], [2, 3, 7, 7, 11], [2, 5, 5, 7, 11], [2, 7, 7, 7, 7], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [3, 3, 3, 3, 3, 3, 5, 7], [3, 3, 3, 3, 3, 5, 5, 5], [3, 3, 3, 3, 7, 11], [3, 3, 3, 5, 5, 11], [3, 3, 3, 7, 7, 7], [3, 3, 5, 5, 7, 7], [3, 5, 5, 5, 5, 7], [3, 5, 11, 11], [5, 5, 5, 5, 5, 5], [5, 7, 7, 11]] }
  constraints:
    - "1 ≤ len(prices) ≤ 30"
    - "1 ≤ prices[i] ≤ 40"
    - "1 ≤ budget ≤ 40"
  hints:
    - "To avoid listing [2, 3] and [3, 2] separately, in what order should you pick items?"
    - "Sort the prices and only pick items at or after the last one you picked; staying at the same index allows buying it again."
    - "prices.sort(); def go(start, left): if left == 0: record cur; for i in range(start, n): if prices[i] > left: break; cur.append(prices[i]); go(i, left - prices[i]); cur.pop()"
  complexity: { time: "Exponential in budget / min(price)", space: "O(budget / min(price)) besides the output" }
---
Given distinct positive item prices and a budget, return every way to spend the budget exactly, where any item may be bought several times. Write each way as a non-decreasing list of prices; the ways may come in any order.

```
prices = [2, 3, 6, 7]
budget = 7
->  [[2, 2, 3], [7]]

prices = [2, 3, 5]
budget = 8
->  [[2, 2, 2, 2], [2, 3, 3], [3, 5]]
```
