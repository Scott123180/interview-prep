---
id: coding-job-cooldown
title: Schedule jobs with a cooldown
category: coding
subcategory: heaps
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [heap, greedy, counting]
why_asked: Can be solved by simulation with a heap or by a counting formula; interviewers like candidates who see both and can argue the formula.
signals:
  - "Notices the most frequent job decides the frame: (max - 1) · (n + 1) + number of jobs with max count"
  - Takes the larger of that and the number of jobs
  - Or simulates with a max-heap and a cooldown queue
  - Tests n = 0 and many distinct jobs
pitfalls:
  - Forgets that the answer is at least the number of jobs
  - Counts the idle slots after the last job
  - Simulates one time unit at a time with a scan, too slow
follow_ups:
  - Return one valid schedule.
  - Jobs must run in the given order. What then?
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Greedy algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Greedy_algorithm
    accessed: 2026-12-31
coding:
  signature: "leastTime(jobs: string[], cooldown: int) -> int"
  todo: "Return the fewest time units to run every job with the cooldown."
  examples:
    - { args: [["A", "A", "A", "B", "B", "B"], 2], expected: 8 }
    - { args: [["A", "C", "A", "B", "D", "B"], 1], expected: 6 }
  hidden:
    - { name: "no cooldown", args: [["A", "A", "A"], 0], expected: 3 }
    - { name: "one job", args: [["Z"], 5], expected: 1 }
    - { name: "one type", args: [["A", "A", "A"], 3], expected: 9 }
    - { name: "many types", args: [["A", "B", "C", "D", "E", "A"], 2], expected: 6 }
    - { args: [["A", "A", "A", "B", "B", "C"], 2], expected: 7 }
    - { name: "two at max", args: [["A", "A", "B", "B", "C", "C", "D"], 3], expected: 7 }
    - { name: "long list", args: [["A", "G", "A", "D", "E", "C", "G", "A", "E", "B", "B", "A", "B", "D", "G", "G", "G", "E", "A", "G", "E", "D", "B", "B", "A", "F", "F", "B", "G", "D", "B", "A", "B", "F", "E", "F", "B", "B", "A", "D", "C", "F", "C", "B", "C", "D", "G", "D", "G", "A", "B", "G", "A", "G", "D", "D", "D", "B", "A", "C", "D", "E", "C", "A", "C", "E", "F", "D", "B", "B", "E", "B", "E", "D", "G", "F", "G", "F", "C", "B", "G", "B", "F", "C", "E", "G", "E", "E", "E", "E", "F", "C", "C", "B", "B", "D", "E", "B", "B", "F", "B", "F", "D", "A", "E", "C", "C", "B", "B", "B", "G", "A", "B", "G", "B", "E", "D", "E", "A", "G", "E", "A", "F", "C", "G", "A", "F", "C", "D", "A", "A", "E", "A", "F", "D", "F", "A", "E", "B", "B", "G", "A", "E", "D", "A", "B", "F", "B", "C", "B", "D", "B", "F", "B", "B", "A", "F", "G", "E", "C", "F", "C", "C", "D", "D", "B", "A", "E", "B", "G", "B", "D", "G", "A", "A", "D", "G", "B", "D", "B", "B", "G", "C", "F", "E", "E", "D", "G", "B", "B", "F", "C", "G", "D", "G", "A", "G", "C", "D", "B"], 4], expected: 221 }
  constraints:
    - "1 ≤ len(jobs) ≤ 10⁴"
    - "Each job is an uppercase letter"
    - "0 ≤ cooldown ≤ 100"
  hints:
    - "Look only at the most frequent job type. What is the least time just its runs and their cooldowns take?"
    - "Its runs make (max - 1) frames of length cooldown + 1, plus a last frame with every type that also has the max count. Other jobs fill the gaps."
    - "count = Counter(jobs).values(); top = max(count); ties = sum(c == top for c in count); return max(len(jobs), (top - 1) * (cooldown + 1) + ties)"
  complexity: { time: "O(n)", space: "O(1) for 26 job types" }
---
A worker runs one job per time unit or stays idle. Jobs of the same type need at least cooldown time units between them. Jobs may run in any order. Return the fewest time units needed to run all of them.

```
jobs     = ["A", "A", "A", "B", "B", "B"]
cooldown = 2
->  8

jobs     = ["A", "C", "A", "B", "D", "B"]
cooldown = 1
->  6
```
