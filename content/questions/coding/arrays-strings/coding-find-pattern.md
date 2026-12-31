---
id: coding-find-pattern
title: Find every place a pattern occurs
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [strings, rolling-hash]
why_asked: Moves past the naive scan to hashing (Rabin–Karp) or prefix-function ideas; interviewers look at how collisions are handled.
signals:
  - Starts with the O(n · m) scan and states its cost
  - Uses a rolling hash, updating the window hash in O(1), and checks real matches on equal hashes
  - Handles a pattern longer than the text and overlapping matches
  - Names KMP as the worst-case linear alternative
pitfalls:
  - Trusts hash equality without comparing the strings
  - Skips past a match and misses overlapping ones
  - Recomputes each window’s hash from scratch
follow_ups:
  - Search for many patterns at once.
  - Find the longest substring that appears twice.
references:
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
  - title: Rabin–Karp algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Rabin%E2%80%93Karp_algorithm
    accessed: 2026-12-31
coding:
  signature: "findPattern(text: string, pattern: string) -> int[]"
  todo: "Return every index where pattern starts in text, overlaps included."
  examples:
    - { args: ["abababa", "aba"], expected: [0, 2, 4] }
    - { args: ["hello", "world"], expected: [] }
  hidden:
    - { name: "pattern longer than text", args: ["ab", "abc"], expected: [] }
    - { name: "whole text", args: ["same", "same"], expected: [0] }
    - { name: "one character", args: ["banana", "a"], expected: [1, 3, 5] }
    - { name: "repeated letters", args: ["aaaa", "aa"], expected: [0, 1, 2] }
    - { args: ["the cat sat on the mat", "at"], expected: [5, 9, 20] }
    - { name: "long text", args: ["abababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababababc", "babc"], expected: [2999] }
  constraints:
    - "1 ≤ len(pattern) ≤ 10⁴"
    - "0 ≤ len(text) ≤ 10⁵"
  hints:
    - "Comparing the pattern at every position costs O(n · m). Can you compare a window with the pattern faster than character by character?"
    - "Give each window a hash you can update in O(1) as it slides (Rabin–Karp). Only when hashes match, compare the characters."
    - "h = hash(pattern); w = hash(text[:m]); for i in range(n - m + 1): if w == h and text[i:i+m] == pattern: out.append(i); slide w: remove text[i], add text[i + m]"
  complexity: { time: "O(n + m) expected", space: "O(1) besides the output" }
---
A log search tool must report every position where a pattern starts in a text, including overlapping matches. Return the start indexes in increasing order. The pattern is never empty.

```
text    = "abababa"
pattern = "aba"
->  [0, 2, 4]

text    = "hello"
pattern = "world"
->  []
```
