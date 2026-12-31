---
id: coding-majority-vote
title: The value with a majority
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [arrays, voting, hashing]
why_asked: Has an obvious hash-map answer and a clever constant-space one; interviewers use it to see whether you can find and justify the better algorithm.
signals:
  - Gives the counting solution first, O(n) time and O(n) space
  - Reaches the Boyer–Moore voting idea for O(1) space and explains why the majority survives
  - Notes when a second pass is needed (if a majority is not guaranteed)
  - Tests a single vote and a slim majority
pitfalls:
  - Sorts and returns the middle value without saying it costs O(n log n)
  - Uses the voting trick without the verification pass when a majority may not exist
follow_ups:
  - Find every value that appears more than n/3 times.
  - What if no majority is guaranteed?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Boyer–Moore majority vote algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Boyer%E2%80%93Moore_majority_vote_algorithm
    accessed: 2026-12-31
coding:
  signature: "majority(votes: int[]) -> int"
  todo: "Return the value that appears more than half the time."
  examples:
    - { args: [[3, 1, 3, 3, 2]], expected: 3 }
    - { args: [[7]], expected: 7 }
  hidden:
    - { name: "two equal votes", args: [[5, 5]], expected: 5 }
    - { name: "slim majority", args: [[1, 2, 1, 2, 1]], expected: 1 }
    - { name: "majority at the end", args: [[4, 9, 9, 9]], expected: 9 }
    - { name: "negative values", args: [[-1, -1, 0]], expected: -1 }
    - { args: [[2, 2, 1, 1, 1, 2, 2]], expected: 2 }
    - { name: "long list", args: [[8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 4, 5, 5, 1, 2, 5, 3, 2, 2, 1, 7, 2, 3, 2, 5, 7, 7, 3, 3, 3, 4, 6, 4, 6, 2, 0, 5, 7, 2, 6, 1, 1, 6, 5, 6, 5, 4, 1, 4, 3, 1, 3, 1, 7, 3, 5, 3, 3, 4, 2, 1, 1, 5, 6, 7, 6, 4, 7, 7, 3, 3, 1, 5, 6, 1, 7, 5, 4, 5, 3, 5, 1, 0, 3, 5, 0, 3, 1, 4, 6, 1, 2, 3, 4, 4, 6, 5, 5, 4, 3, 3, 6, 3, 3, 3, 2, 3, 1, 4, 5, 7, 3, 2, 4, 4, 3, 1, 4, 2, 7, 4, 2, 2, 6, 1, 7, 7, 0, 4, 2, 4, 0, 3, 0, 2, 2, 0, 3, 7, 3, 0, 5, 4, 6, 1, 2, 0, 7, 4, 6, 6, 6, 1, 3, 7, 1, 7, 0, 4, 3, 5, 5, 4, 4, 1, 1, 7, 3, 7, 1, 7, 4, 4, 6, 3, 6, 5, 2, 1, 7, 3, 1, 4, 7, 5, 7, 2, 7, 5, 2, 6, 0, 2, 4, 3, 5, 7, 6, 5, 3, 6, 1, 3, 3, 2, 1, 7, 2, 3, 4, 3, 1, 4, 2, 0, 6, 6, 1, 4, 7, 7, 5, 0, 2, 0, 5, 4, 3, 2, 7, 1, 2, 4, 3, 3, 7, 6, 6, 7, 7, 4, 6, 4, 2, 0, 2, 1, 1, 5, 4, 1, 2, 1, 4, 2, 5, 5, 3, 3, 3, 4, 1, 1, 7, 2, 4, 6, 1, 5, 2, 5, 0, 0, 3, 3, 5, 2, 2, 7, 3, 3, 2, 3, 2, 2, 7, 0, 1, 3, 5, 2, 3, 1, 5, 5, 2, 7, 5, 1, 2, 2, 2, 4, 7, 3, 1, 5, 5, 2, 3, 2, 2, 7, 1, 2, 1, 1, 4, 5, 1, 0, 3, 1, 7, 6, 2, 6, 2, 5, 4, 4, 5, 6, 2, 3, 3, 4, 4, 6, 0, 2, 4, 1, 1, 5, 1, 4, 1, 6, 5, 7, 5, 7, 3, 1, 6, 1, 5, 7, 0, 7, 7, 1, 3, 1, 7, 5, 5, 2, 7, 5, 7, 5, 0, 6, 3, 0, 7, 5, 3, 7, 2, 1, 5, 7, 2, 7, 1, 4, 1, 0, 7, 7, 3, 5, 2, 2, 4, 2, 1, 6, 4, 7, 4, 6, 4, 4, 7, 5, 3, 6, 6, 6, 6, 6, 4, 6, 0, 5, 4, 6, 1, 3, 3, 0, 0, 5, 3, 5, 1, 4, 2, 4, 1, 6, 2, 1, 3, 0, 6, 2, 5, 4, 2, 2, 0, 3, 2, 6, 0, 0, 3, 1, 4, 4, 7, 3, 7, 7, 7, 2, 6, 4, 1, 1, 3, 2, 3, 0, 6, 7, 1, 1, 5, 2, 6, 4, 3, 5, 5, 7, 7, 5, 6, 1, 7, 5, 6, 0, 5, 4, 2, 7, 6, 6, 6, 3, 0, 5, 5, 2, 1, 1, 3, 0, 0, 2, 3, 3, 5]], expected: 8 }
  constraints:
    - "1 ≤ len(votes) ≤ 5 · 10⁴"
    - "A value appears more than len(votes) / 2 times"
  hints:
    - "A hash map of counts works. Can you do it with only a couple of variables?"
    - "Pair off each vote with a different vote and cancel both. Which value must be left at the end?"
    - "candidate = None; count = 0; for v in votes: if count == 0: candidate = v; count += 1 if v == candidate else -1; return candidate"
  complexity: { time: "O(n)", space: "O(1)" }
---
Replicas vote on a value, and more than half of them are known to agree. Given the votes, return the majority value.

```
votes = [3, 1, 3, 3, 2]
->  3

votes = [7]
->  7
```
