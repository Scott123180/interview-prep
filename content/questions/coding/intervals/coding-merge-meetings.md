---
id: coding-merge-meetings
title: Merge overlapping meetings
category: coding
subcategory: intervals
tracks: [ic]
levels: [senior]
difficulty: medium
tags: [intervals, sorting]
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
---
Given a list of meetings as [start, end] pairs in minutes since midnight, merge the ones that overlap and return the busy blocks in order.

```
[[540, 600], [570, 630], [700, 720], [720, 750]]  ->  [[540, 630], [700, 750]]
```

Agree with your interviewer whether meetings that only touch (one ends when the next starts) should merge.
