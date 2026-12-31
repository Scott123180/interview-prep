---
id: coding-merge-meetings
title: Merge overlapping meetings
category: coding
subcategory: intervals
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [intervals, sorting]
why_asked: "The standard interval question: sort, then merge in one pass. It checks touching ends and nested meetings."
signals:
  - Asks about touching meetings, unsorted input and empty input
  - Sorts by start time and merges in one pass, O(n log n)
  - Takes the maximum end, so a meeting inside another is handled
  - Does not change the input unexpectedly, or says so
  - Walks through an example to test
follow_ups:
  - How do you find free slots common to two people's calendars?
  - What if meetings arrive one at a time?
  - How would you handle time zones?
  - What is the cost if the input is already sorted?
pitfalls:
  - "Compares only neighbors before sorting"
  - "Takes the later meeting’s end instead of the maximum end, breaking nested meetings"
  - "Leaves out the last merged meeting"
references:
  - title: "Interval scheduling"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Interval_scheduling
    accessed: 2026-12-31
  - title: "Elements of Programming Interviews in Python"
    author: "Adnan Aziz, Tsung-Hsien Lee and Amit Prakash"
    year: 2018
coding:
  signature: "mergeMeetings(meetings: int[][]) -> int[][]"
  todo: "Return the busy blocks, sorted by start."
  examples:
    - { args: [[[540, 600], [570, 630], [700, 720], [720, 750]]], expected: [[540, 630], [700, 750]] }
    - { args: [[[60, 120]]], expected: [[60, 120]] }
  hidden:
    - { name: "no meetings", args: [[]], expected: [] }
    - { name: "unsorted input", args: [[[700, 720], [540, 600], [570, 630]]], expected: [[540, 630], [700, 720]] }
    - { name: "one inside another", args: [[[100, 500], [200, 300]]], expected: [[100, 500]] }
    - { name: "a chain", args: [[[1, 3], [2, 4], [4, 6], [8, 9]]], expected: [[1, 6], [8, 9]] }
    - { name: "duplicates", args: [[[5, 10], [5, 10]]], expected: [[5, 10]] }
    - { name: "gaps", args: [[[1, 2], [3, 4]]], expected: [[1, 2], [3, 4]] }
  constraints:
    - "0 ≤ n ≤ 10⁴"
    - "0 ≤ start < end ≤ 1440"
  hints:
    - "What changes if the meetings are sorted by start time?"
    - "Sort by start, then walk once: extend the last block while the next meeting starts before (or when) it ends; otherwise start a new block."
    - "sort by start; out = []; for s, e in meetings: if out and s <= out[-1][1]: out[-1][1] = max(out[-1][1], e) else: out.append([s, e]); return out"
  complexity: { time: "O(n log n)", space: "O(n)" }
---
Given a list of meetings as [start, end] pairs in minutes since midnight, merge the ones that overlap and return the busy blocks in order.

```
[[540, 600], [570, 630], [700, 720], [720, 750]]  ->  [[540, 630], [700, 750]]
```

Meetings that only touch (one ends when the next starts) form one busy block, as in the example.
