---
id: coding-meeting-rooms
title: Minimum number of meeting rooms
category: coding
subcategory: intervals
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [intervals, heap, sweep-line]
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
---
Given meetings as [start, end) pairs, return the minimum number of rooms needed so that no two overlapping meetings share a room.

```
[[0, 30], [5, 10], [15, 20]]  ->  2
[[7, 10], [2, 4]]             ->  1
```
