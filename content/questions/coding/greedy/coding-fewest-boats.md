---
id: coding-fewest-boats
title: Fewest boats for an evacuation
category: coding
subcategory: greedy
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [greedy, two-pointers, sorting]
why_asked: "Sorting plus two pointers with a greedy pairing: always try to pair the heaviest person with the lightest."
signals:
  - Sorts weights
  - Pairs the heaviest with the lightest when they fit, otherwise sends the heaviest alone
  - Explains why that pairing is safe
  - O(n log n)
pitfalls:
  - Pairs neighbors after sorting
  - Allows more than two people per boat
follow_ups:
  - Boats hold up to three people.
  - Weights are small integers. Can you avoid the sort?
references:
  - title: Greedy algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Greedy_algorithm
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "fewestBoats(weights: int[], limit: int) -> int"
  todo: "Return the fewest boats (each takes ≤ 2 people and ≤ limit weight)."
  examples:
    - { args: [[1, 2], 3], expected: 1 }
    - { args: [[3, 2, 2, 1], 3], expected: 3 }
  hidden:
    - { name: "one person", args: [[5], 5], expected: 1 }
    - { name: "nobody pairs", args: [[3, 5, 3, 4], 5], expected: 4 }
    - { name: "everyone pairs", args: [[1, 1, 1, 1], 2], expected: 2 }
    - { name: "heaviest pairs with lightest", args: [[1, 4, 2, 3], 5], expected: 2 }
    - { args: [[2, 2, 2], 4], expected: 2 }
    - { name: "many people", args: [[75, 97, 96, 2, 38, 39, 72, 69, 24, 51, 76, 73, 52, 38, 78, 27, 2, 21, 91, 24, 82, 60, 66, 25, 84, 86, 31, 55, 59, 78, 58, 12, 3, 74, 42, 62, 27, 2, 51, 68, 39, 32, 93, 8, 80, 71, 37, 81, 89, 5, 91, 77, 37, 90, 68, 93, 40, 49, 13, 16, 82, 50, 38, 63, 63, 40, 72, 96, 28, 38, 25, 14, 77, 68, 92, 12, 96, 8, 76, 19, 26, 1, 49, 50, 69, 45, 89, 46, 81, 76, 13, 48, 39, 60, 93, 55, 70, 60, 50, 68, 69, 7, 13, 98, 7, 5, 44, 12, 16, 61, 8, 60, 44, 90, 41, 86, 53, 47, 15, 95, 23, 19, 71, 25, 22, 80, 20, 100, 72, 84, 56, 5, 70, 35, 86, 30, 24, 79, 29, 34, 82, 35, 44, 22, 31, 83, 52, 76, 66, 76, 97, 67, 94, 85, 55, 21, 43, 38, 23, 94, 3, 54, 7, 31, 42, 4, 59, 17, 48, 57, 72, 98, 61, 38, 52, 11, 24, 10, 10, 56, 89, 76, 9, 50, 39, 42, 15, 34, 14, 92, 19, 62, 78, 89, 28, 22, 26, 78, 26, 9, 31, 71, 46, 14, 19, 77, 51, 66, 35, 84, 31, 66, 96, 37, 42, 52, 5, 2, 27, 8, 58, 56, 93, 62, 11, 13, 63, 26, 100, 89, 53, 8, 42, 62, 4, 12, 91, 15, 62, 82, 52, 51, 20, 7, 69, 96, 39, 29, 33, 95, 49, 9, 92, 5, 79, 19, 92, 10, 74, 58, 23, 93, 19, 47, 38, 89, 72, 46, 76, 79, 72, 91, 36, 36, 42, 44, 74, 49, 41, 66, 7, 76, 87, 10, 47, 91, 84, 86, 12, 54, 55, 58, 97, 27, 31, 17, 88, 26, 88, 38], 100], expected: 154 }
  constraints:
    - "1 ≤ len(weights) ≤ 5 · 10⁴"
    - "1 ≤ weights[i] ≤ limit ≤ 3 · 10⁴"
  hints:
    - "The heaviest person needs a boat no matter what. Who is the best person to share it with?"
    - "Sort; with pointers at both ends, put the heaviest in a boat and add the lightest if they fit."
    - "w.sort(); i, j = 0, n - 1; boats = 0; while i <= j: if w[i] + w[j] <= limit: i += 1; j -= 1; boats += 1; return boats"
  complexity: { time: "O(n log n)", space: "O(1) besides sorting" }
---
Each boat carries at most two people whose total weight is at most limit. Every person weighs at most limit. Return the fewest boats needed to carry everyone.

```
weights = [1, 2]
limit   = 3
->  1

weights = [3, 2, 2, 1]
limit   = 3
->  3
```
