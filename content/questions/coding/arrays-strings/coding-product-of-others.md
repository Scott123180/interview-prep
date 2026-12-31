---
id: coding-product-of-others
title: Product of all other factors
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [arrays, prefix-product]
why_asked: Forbids the obvious division, so it shows whether you can build prefix and suffix information and handle zeros.
signals:
  - Uses prefix products from the left and suffix products from the right
  - Handles one zero and several zeros without special cases
  - Reaches O(1) extra space by reusing the output array
  - Explains why division fails with zeros
pitfalls:
  - Divides the total product by each value, which breaks on zero
  - Uses two nested loops, O(n²)
follow_ups:
  - Do it with O(1) extra space besides the output.
  - What if the products can overflow 64 bits?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Prefix sum
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Prefix_sum
    accessed: 2026-12-31
coding:
  signature: "productOfOthers(factors: int[]) -> int[]"
  todo: "Return, for each position, the product of every other factor, without division."
  examples:
    - { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] }
    - { args: [[2, 0, 5]], expected: [0, 10, 0] }
  hidden:
    - { name: "two factors", args: [[3, 7]], expected: [7, 3] }
    - { name: "two zeros", args: [[0, 4, 0]], expected: [0, 0, 0] }
    - { name: "negative factors", args: [[-1, 2, -3]], expected: [-6, 3, -2] }
    - { name: "ones", args: [[1, 1, 1, 1]], expected: [1, 1, 1, 1] }
    - { args: [[5, 1, 2, 0, 3]], expected: [0, 0, 0, 30, 0] }
    - { args: [[2, 3, 2, 3, 2]], expected: [36, 24, 36, 24, 36] }
  constraints:
    - "2 ≤ len(factors) ≤ 10⁵"
    - "-30 ≤ factors[i] ≤ 30"
    - "Every product fits in a 32-bit integer"
  hints:
    - "The answer at i is (product of everything left of i) × (product of everything right of i)."
    - "Fill the output with left products in one pass, then sweep from the right keeping a running product of the right side."
    - "out = [1] * n; left = 1; for i in range(n): out[i] = left; left *= f[i]; right = 1; for i in reversed(range(n)): out[i] *= right; right *= f[i]; return out"
  complexity: { time: "O(n)", space: "O(1) besides the output" }
---
A pricing model multiplies many adjustment factors. For each position, return the product of all the other factors. Do it without division, in O(n) time.

```
factors = [1, 2, 3, 4]
->  [24, 12, 8, 6]

factors = [2, 0, 5]
->  [0, 10, 0]
```
