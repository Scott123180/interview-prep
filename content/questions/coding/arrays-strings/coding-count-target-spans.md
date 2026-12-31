---
id: coding-count-target-spans
title: Count stretches that sum to a target
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [prefix-sum, hashing]
why_asked: Combines prefix sums with a hash map of counts; candidates who try a sliding window learn it fails with negative values.
signals:
  - Keeps a map from prefix sum to how many times it has appeared
  - Adds count[prefix - target] at each step, starting with count[0] = 1
  - Explains why a sliding window fails with negative numbers
  - States O(n) time and space
pitfalls:
  - Uses a sliding window, which is wrong when values can be negative
  - Forgets the empty prefix, missing stretches that start at index 0
  - Checks every pair of ends, O(n²)
follow_ups:
  - Return the longest such stretch instead.
  - Count stretches whose sum is divisible by k.
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Prefix sum
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Prefix_sum
    accessed: 2026-12-31
coding:
  signature: "countSpans(changes: int[], target: int) -> int"
  todo: "Return how many contiguous stretches sum to target."
  examples:
    - { args: [[1, 1, 1], 2], expected: 2 }
    - { args: [[3, -1, 1, 2], 3], expected: 3 }
  hidden:
    - { name: "one value equal to target", args: [[5], 5], expected: 1 }
    - { name: "nothing matches", args: [[1, 2, 3], 7], expected: 0 }
    - { name: "zero target with zeros", args: [[0, 0, 0], 0], expected: 6 }
    - { name: "negative target", args: [[-1, -1, 1], -1], expected: 3 }
    - { args: [[2, -2, 2, -2], 0], expected: 4 }
    - { name: "long list", args: [[-2, -2, 3, 0, -1, -1, 1, 0, 0, 0, -2, 2, 0, -1, 2, 1, -2, -2, 0, -3, -1, 0, 3, 2, 2, 1, 0, 1, 3, 0, 1, -3, 3, 3, -1, 0, -3, -2, 3, 3, 1, 3, 2, -1, -3, -3, -1, -2, 1, -2, 1, -2, 0, 1, -2, -2, 3, -3, 2, 2, -1, -1, -2, -1, 0, 3, 3, 1, -3, -2, -3, 0, 3, -3, -2, -1, -3, -3, 2, 2, -1, 3, -1, 0, -1, -2, -2, -3, 0, -1, -2, -3, 1, -3, -3, 0, 2, 3, -1, 2, 3, -1, 0, -3, 2, 2, -3, 3, -3, 3, -2, 0, 0, 3, 3, 0, 3, 3, -2, -2, 3, 1, 1, -1, -3, -3, -1, 0, 3, -2, 3, -3, 0, -2, 3, -3, 2, 0, 3, -2, 0, 3, -1, 3, -1, 0, -3, 0, 3, 0, 2, 0, 2, -1, 2, 2, -2, -1, -3, -2, 3, -1, -3, 0, 3, 0, -3, 3, -1, 1, 3, 2, -1, 2, 0, 3, -1, 1, -2, 3, 0, -1, 1, 1, -3, 3, -3, 2, 1, 3, -2, 3, 3, -1, 0, 1, 2, -2, 3, -2], 4], expected: 618 }
  constraints:
    - "1 ≤ len(changes) ≤ 2 · 10⁴"
    - "-1000 ≤ changes[i] ≤ 1000"
    - "-10⁷ ≤ target ≤ 10⁷"
  hints:
    - "A stretch from i to j sums to prefix[j + 1] - prefix[i]. What are you looking for at each j?"
    - "Walk once, keeping the running sum and a map of how often each earlier running sum appeared. Each earlier sum equal to (current - target) ends one stretch here."
    - "seen = {0: 1}; total = count = 0; for c in changes: total += c; count += seen.get(total - target, 0); seen[total] = seen.get(total, 0) + 1; return count"
  complexity: { time: "O(n)", space: "O(n)" }
---
A ledger records daily balance changes, positive or negative. Count the contiguous stretches of days whose changes add up to exactly the target.

```
changes = [1, 1, 1]
target  = 2
->  2

changes = [3, -1, 1, 2]
target  = 3
->  3
```
