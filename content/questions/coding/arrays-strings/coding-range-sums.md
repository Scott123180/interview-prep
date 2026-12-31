---
id: coding-range-sums
title: Answer many range-total queries
category: coding
subcategory: arrays-strings
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [prefix-sum, arrays]
why_asked: Introduces prefix sums, a tool behind many medium problems; it checks whether you trade a little preprocessing for fast queries.
signals:
  - Builds a prefix-sum array once, O(n)
  - Answers each query as prefix[j + 1] - prefix[i] in O(1)
  - Uses a wide integer type for large totals
  - Is careful with inclusive ends and off-by-one indexes
pitfalls:
  - Sums each range from scratch, O(n · q)
  - Gets the inclusive end wrong by one
  - Overflows a 32-bit total
follow_ups:
  - The values change between queries. What structure would you use?
  - Do the same for rectangles in a 2-D grid.
references:
  - title: Programming Pearls, 2nd edition
    author: Jon Bentley
    publisher: Addison-Wesley
    year: 1999
  - title: Prefix sum
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Prefix_sum
    accessed: 2026-12-31
coding:
  signature: "rangeSums(sales: int[], queries: int[][]) -> long[]"
  todo: "Return the total of sales[i..j] for each query [i, j]."
  examples:
    - { args: [[5, 1, 4, 2], [[0, 1], [1, 3], [2, 2]]], expected: [6, 7, 4] }
    - { args: [[10], [[0, 0]]], expected: [10] }
  hidden:
    - { name: "no queries", args: [[1, 2, 3], []], expected: [] }
    - { name: "whole range", args: [[1, 2, 3], [[0, 2]]], expected: [6] }
    - { name: "negative values", args: [[-3, 5, -2], [[0, 2], [1, 2]]], expected: [0, 3] }
    - { name: "large totals", args: [[2000000000, 2000000000], [[0, 1]]], expected: [4000000000] }
    - { args: [[4, 0, 0, 4], [[1, 2], [0, 3], [3, 3]]], expected: [0, 8, 4] }
    - { name: "many queries", args: [[2, 76, 54, -94, -29, -6, -95, -74, -14, 10, -80, 63, -57, -8, -69, 56, 86, -81, 24, -87, 76, 22, 46, 92, 99, 40, -38, 12, -57, -32, -24, 44, -56, -89, 31, -60, 91, -52, -55, 10, -21, -51, 76, 7, 80, -14, -19, -41, 29, -53, 1, 75, 33, 4, 20, -15, 11, -10, 52, 84, -58, -44, 12, -50, -75, 96, 97, 4, -60, -32, 74, -22, -46, 89, 90, -97, -93, -3, -68, -10, -37, 83, -58, -13, -24, -88, 40, 48, 26, 63, 46, 83, 16, -21, -76, 82, -77, -26, 3, 92, 68, -55, -16, 10, 36, -26, 77, 80, 39, 75, -8, 58, -87, -74, -12, -42, -41, -89, -42, -19, 77, -72, 13, 49, 15, 68, 63, -37, 15, 72, 89, -95, 43, -71, -13, -21, 73, -36, 97, 84, -82, -99, -1, 6, 99, -100, 58, -4, -94, 47, 3, 73, 26, -41, -45, 46, 41, -54, -32, -92, 70, -23, -15, 41, 0, -11, 67, 82, -14, -23, -60, 88, -88, 17, -35, 33, -73, -29, 54, 90, -85, 24, -99, -1, 7, 60, 17, 9, -99, -8, 67, -8, 59, -19, -74, -96, -1, -76, 79, -70, 78, 18, 88, 5, -69, -18, 97, -92, -20, 37, -82, -54, 7, 67, 72, -14, -63, 40, 8, -10, 11, 88, 32, -32, -62, 82, 23, 72, -87, 67, 77, -73, 16, -46, -16, -59, -88, -18, 76, 79, 57, -14, -80, -33, -94, -64, -13, -59, -6, 40, 50, -21, -48, -3, 71, 55, 29, -33, 85, -38, -99, -47, 21, 40, -39, 70, -48, -85, -67, -84, -81, 93, -15, -88, 40, -99, -31, 100, -72, 7, 100, 79, -82, 56, 97, 7, 1, 2, -65, -10, 55, -43, 32, 85, 40, -34, -58, -84, 50, -58], [[9, 294], [23, 34], [23, 87], [57, 165], [275, 280], [165, 279], [85, 265], [48, 208], [165, 202], [108, 245], [114, 215], [106, 179], [215, 264], [63, 79], [45, 244], [16, 169], [95, 130], [148, 198], [164, 237], [252, 259], [112, 293], [210, 298], [280, 288], [19, 88], [121, 126], [5, 141], [11, 14], [27, 44], [32, 155], [15, 29], [131, 205], [34, 84], [27, 57], [175, 270], [51, 77], [172, 285], [37, 265], [14, 297], [8, 267], [67, 279]]], expected: [116, 22, -41, 254, 5, -582, 232, 241, -32, -208, -100, 254, -140, -106, 153, 530, 358, -195, -134, 118, -433, -262, 195, 42, 136, 146, -71, -146, 271, 258, -225, -32, -125, -540, 136, -454, 138, 12, 45, -421] }
  constraints:
    - "1 ≤ len(sales) ≤ 10⁵"
    - "0 ≤ len(queries) ≤ 10⁵"
    - "0 ≤ i ≤ j < len(sales)"
    - "|sales[k]| ≤ 2 · 10⁹"
  hints:
    - "If you knew the total of the first k days for every k, how would you get the total of days i to j?"
    - "Build prefix[k] = sales[0] + … + sales[k - 1]. The answer for [i, j] is prefix[j + 1] - prefix[i]."
    - "prefix = [0]; for s in sales: prefix.append(prefix[-1] + s); return [prefix[j + 1] - prefix[i] for i, j in queries]"
  complexity: { time: "O(n + q)", space: "O(n)" }
---
A dashboard holds daily sales and answers many questions of the form "total sales from day i to day j, inclusive". Given the sales and the queries [i, j], return the answers in order.

```
sales   = [5, 1, 4, 2]
queries = [[0, 1], [1, 3], [2, 2]]
->  [6, 7, 4]

sales   = [10]
queries = [[0, 0]]
->  [10]
```
