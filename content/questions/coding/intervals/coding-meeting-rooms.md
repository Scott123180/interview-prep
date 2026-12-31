---
id: coding-meeting-rooms
title: Minimum number of meeting rooms
category: coding
subcategory: intervals
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [intervals, heap, sweep-line]
why_asked: "A step up from merging meetings: the answer is the peak number of overlaps, found with a sweep or a heap of end times."
signals:
  - Recognizes the answer as the maximum number of overlapping meetings
  - Uses a sweep over sorted starts and ends, or a min-heap of end times
  - Handles a meeting ending exactly when another starts
  - States O(n log n) and why
  - Can return the room assignment as well as the count
follow_ups:
  - How would you return which meeting goes in which room?
  - What if rooms have different capacities?
  - How does it change if bookings arrive one at a time?
  - Can you beat O(n log n) if times are small integers?
pitfalls:
  - "Counts a meeting that starts exactly when another ends as an overlap"
  - "Merges meetings and counts the groups instead"
  - "Sorts only the starts and loses the ends"
references:
  - title: "Interval scheduling"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Interval_scheduling
    accessed: 2026-12-31
  - title: "Heap (data structure)"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Heap_(data_structure)
    accessed: 2026-12-31
coding:
  signature: "minRooms(meetings: int[][]) -> int"
  todo: "Return the fewest rooms so no overlapping meetings share one."
  examples:
    - { args: [[[0, 30], [5, 10], [15, 20]]], expected: 2 }
    - { args: [[[7, 10], [2, 4]]], expected: 1 }
  hidden:
    - { name: "no meetings", args: [[]], expected: 0 }
    - { name: "touching meetings share a room", args: [[[1, 5], [5, 10]]], expected: 1 }
    - { name: "nested", args: [[[1, 10], [2, 9], [3, 8]]], expected: 3 }
    - { args: [[[1, 2]]], expected: 1 }
    - { args: [[[9, 10], [4, 9], [4, 17]]], expected: 2 }
    - { args: [[[0, 5], [1, 2], [1, 10], [6, 7], [3, 4]]], expected: 3 }
  constraints:
    - "0 ≤ n ≤ 10⁴"
    - "Meetings are [start, end): one ending at 5 and one starting at 5 can share a room"
  hints:
    - "Think about the moments when a meeting starts or ends. When do you need the most rooms at once?"
    - "Sort the start times and the end times separately, or keep a min-heap of end times of meetings in progress."
    - "starts = sorted(s); ends = sorted(e); rooms = best = 0; j = 0; for s in starts: while ends[j] <= s: rooms -= 1; j += 1; rooms += 1; best = max(best, rooms); return best"
  complexity: { time: "O(n log n)", space: "O(n)" }
---
Given meetings as [start, end) pairs, return the minimum number of rooms needed so that no two overlapping meetings share a room.

```
[[0, 30], [5, 10], [15, 20]]  ->  2
[[7, 10], [2, 4]]             ->  1
```
