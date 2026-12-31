---
id: coding-insert-booking
title: Add a booking to a merged calendar
category: coding
subcategory: intervals
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [intervals, merge]
why_asked: "Uses the sorted, non-overlapping input to do better than re-sorting: copy the before part, merge the overlapping middle, copy the rest."
signals:
  - "Handles three phases: before, overlapping, after"
  - Merges touching intervals as the statement says
  - O(n) without sorting again
  - Tests insertion at the start, end, and over everything
pitfalls:
  - Appends and re-sorts, O(n log n), without noting the cost
  - Misses merging with a touching neighbor
  - Changes the input’s other intervals
follow_ups:
  - Remove a range from the calendar instead.
  - Insert many bookings at once.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Interval scheduling
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Interval_scheduling
    accessed: 2026-12-31
coding:
  signature: "insertBooking(calendar: int[][], booking: int[]) -> int[][]"
  todo: "Return the calendar with booking added, merged and sorted."
  examples:
    - { args: [[[1, 3], [6, 9]], [2, 5]], expected: [[1, 5], [6, 9]] }
    - { args: [[[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8]], expected: [[1, 2], [3, 10], [12, 16]] }
  hidden:
    - { name: "empty calendar", args: [[], [4, 6]], expected: [[4, 6]] }
    - { name: "before everything", args: [[[5, 7]], [1, 2]], expected: [[1, 2], [5, 7]] }
    - { name: "after everything", args: [[[1, 2]], [5, 7]], expected: [[1, 2], [5, 7]] }
    - { name: "touching", args: [[[1, 3], [5, 7]], [3, 5]], expected: [[1, 7]] }
    - { name: "covers everything", args: [[[2, 3], [4, 5], [6, 7]], [1, 9]], expected: [[1, 9]] }
    - { name: "inside a block", args: [[[1, 10]], [3, 4]], expected: [[1, 10]] }
    - { args: [[[1, 5]], [6, 8]], expected: [[1, 5], [6, 8]] }
  constraints:
    - "0 ≤ len(calendar) ≤ 10⁴"
    - "calendar is sorted and non-overlapping"
    - "start ≤ end"
  hints:
    - "The calendar is already sorted. Which blocks can the new booking possibly touch?"
    - "Copy blocks that end before the booking starts; merge every block that overlaps or touches it into one; copy the rest."
    - "out = []; i = 0; while i < n and cal[i][1] < s: out.append(cal[i]); i += 1; while i < n and cal[i][0] <= e: s = min(s, cal[i][0]); e = max(e, cal[i][1]); i += 1; out.append([s, e]); out += cal[i:]"
  complexity: { time: "O(n)", space: "O(n) for the result" }
---
A calendar is a list of busy blocks [start, end], sorted and not overlapping. Add a new booking and return the calendar, still sorted, with overlapping or touching blocks merged.

```
calendar = [[1, 3], [6, 9]]
booking  = [2, 5]
->  [[1, 5], [6, 9]]

calendar = [[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]]
booking  = [4, 8]
->  [[1, 2], [3, 10], [12, 16]]
```
