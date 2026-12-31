---
id: coding-integer-square-root
title: Integer square root without a math library
category: coding
subcategory: binary-search
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [binary-search, math]
why_asked: Binary search over numbers instead of an array, with overflow traps in fixed-width languages.
signals:
  - Searches the largest x with x · x ≤ n
  - Avoids overflow (compares x with n / x, or uses 64-bit math)
  - Handles 0 and 1
  - O(log n); can mention Newton’s method
pitfalls:
  - Uses floating-point sqrt and gets large inputs wrong
  - Overflows x · x
  - Returns the ceiling instead of the floor
follow_ups:
  - Return the square root to 6 decimal places.
  - Use Newton’s method. How fast does it converge?
references:
  - title: Programming Pearls, 2nd edition
    author: Jon Bentley
    publisher: Addison-Wesley
    year: 1999
  - title: Binary search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Binary_search
    accessed: 2026-12-31
coding:
  signature: "integerSqrt(n: long) -> long"
  todo: "Return the largest x with x * x <= n."
  examples:
    - { args: [8], expected: 2 }
    - { args: [16], expected: 4 }
  hidden:
    - { name: "zero", args: [0], expected: 0 }
    - { name: "one", args: [1], expected: 1 }
    - { name: "just below a square", args: [24], expected: 4 }
    - { name: "a square", args: [1000000], expected: 1000 }
    - { name: "large", args: [999999999999], expected: 999999 }
    - { name: "largest allowed", args: [9000000000000000], expected: 94868329 }
  constraints:
    - "0 ≤ n ≤ 9 · 10¹⁵"
  hints:
    - "The answer is between 0 and n. Which half can you rule out by squaring the middle?"
    - "Binary search for the largest x with x · x ≤ n; keep the products in 64-bit integers (or compare x ≤ n / x)."
    - "lo, hi = 0, n; while lo < hi: mid = (lo + hi + 1) // 2; if mid * mid <= n: lo = mid else: hi = mid - 1; return lo"
  complexity: { time: "O(log n)", space: "O(1)" }
---
Return the integer part of the square root of a non-negative number n, that is the largest x with x × x ≤ n, without a square-root function.

```
n = 8
->  2

n = 16
->  4
```
