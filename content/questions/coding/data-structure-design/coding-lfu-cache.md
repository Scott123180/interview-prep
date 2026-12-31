---
id: coding-lfu-cache
title: A least-frequently-used cache
category: coding
subcategory: data-structure-design
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [design, hashing, linked-list]
why_asked: "The harder sibling of LRU: O(1) operations need frequency buckets plus recency order inside each bucket and a tracked minimum frequency."
signals:
  - Keeps key → (value, frequency) and frequency → keys in recency order
  - Tracks the minimum frequency to evict in O(1)
  - Breaks frequency ties by least recent use
  - Resets the minimum frequency to 1 on insert
pitfalls:
  - Scans all keys to find the least frequent, O(n)
  - Forgets the recency tie-break
  - Counts the initial put as zero uses
follow_ups:
  - Let frequencies decay over time.
  - Compare LFU and LRU for a real workload.
references:
  - title: Cache replacement policies
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Cache_replacement_policies
    accessed: 2026-12-31
  - title: Hash table
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Hash_table
    accessed: 2026-12-31
coding:
  signature: "runLfu(capacity: int, ops: string[], args: int[][]) -> int[]"
  todo: "Apply each operation in order; return the result of every get."
  examples:
    - { args: [2, ["put", "put", "get", "put", "get", "get", "put", "get", "get", "get"], [[1, 1], [2, 2], [1], [3, 3], [2], [3], [4, 4], [1], [3], [4]]], expected: [1, -1, 3, -1, 3, 4] }
  hidden:
    - { name: "capacity one", args: [1, ["put", "get", "put", "get", "get"], [[1, 1], [1], [2, 2], [1], [2]]], expected: [1, -1, 2] }
    - { name: "update counts as a use", args: [2, ["put", "put", "put", "put", "get", "get"], [[1, 1], [2, 2], [1, 5], [3, 3], [1], [2]]], expected: [5, -1] }
    - { name: "tie broken by recency", args: [2, ["put", "put", "put", "get", "get", "get"], [[1, 1], [2, 2], [3, 3], [1], [2], [3]]], expected: [-1, 2, 3] }
    - { name: "missing key", args: [2, ["get"], [[9]]], expected: [-1] }
    - { args: [3, ["put", "put", "put", "get", "get", "put", "get", "get", "get"], [[1, 1], [2, 2], [3, 3], [1], [2], [4, 4], [3], [4], [1]]], expected: [1, 2, -1, 4, 1] }
    - { name: "long run", args: [6, ["get", "put", "get", "put", "get", "get", "put", "put", "get", "put", "get", "put", "put", "put", "put", "put", "get", "put", "put", "put", "get", "put", "put", "put", "put", "put", "get", "get", "get", "put", "put", "get", "put", "put", "get", "put", "put", "put", "put", "put", "put", "get", "get", "put", "put", "get", "put", "put", "put", "get", "put", "get", "put", "get", "get", "get", "get", "get", "get", "get", "get", "put", "put", "get", "get", "get", "put", "put", "put", "put", "get", "get", "get", "put", "put", "put", "put", "put", "put", "put", "put", "get", "get", "put", "get", "get", "get", "put", "put", "get", "put", "get", "get", "put", "get", "put", "put", "put", "get", "get", "put", "get", "get", "get", "get", "get", "put", "get", "get", "get", "get", "put", "get", "put", "get", "get", "put", "get", "get", "put", "get", "put", "put", "get", "put", "put", "get", "put", "put", "get", "put", "get", "put", "put", "get", "put", "put", "put", "put", "get", "put", "put", "get", "get", "put", "get", "get", "get", "get", "get", "put", "get", "put", "get", "get", "put", "get", "put", "get", "get", "get", "get", "get", "put", "put", "put", "get", "get", "put", "put", "get", "put", "get", "put", "get", "put", "get", "get", "get", "put", "put", "put", "put", "get", "get", "get", "get", "get", "get", "get", "get", "get", "put", "get", "put", "get", "put", "put", "get", "put", "put", "put", "put", "put", "put", "put", "get", "get", "get", "put", "put", "put", "get", "get", "put", "put", "get", "get", "put", "put", "get", "get", "get", "put", "get", "put", "get", "get", "get", "put", "put", "put", "put", "put", "get", "put", "put", "get", "put", "get", "get", "get", "get", "get", "get", "put", "get", "get", "get", "get", "put", "get", "put", "put", "get", "put", "get", "get", "get", "get", "put", "put", "put", "put", "put", "put", "get", "get", "put", "get", "get", "put", "get", "put", "put", "put", "put", "put", "get", "put", "put", "put", "get", "put", "get", "get", "put", "get", "put", "put", "put", "put", "put", "get", "put", "get", "put", "get", "get", "get", "put", "get", "put", "get", "put", "put", "get", "get", "put", "get", "put", "get", "put", "get", "put", "put", "get", "put", "get", "put", "get", "put", "put", "put", "put", "put", "get", "put", "get", "get", "put", "get", "put", "get", "get", "put", "get", "put", "get", "get", "put", "get", "put", "put", "put", "put", "put", "put", "get", "put", "get", "put", "put", "put", "get", "put", "get", "get", "put", "put", "get", "get", "put", "put", "get", "get", "put", "put", "get", "put", "put", "get", "get", "get", "get", "put", "get", "put", "get", "put", "put", "put", "get", "put", "get", "get", "get", "put", "put", "put", "put", "put", "get", "get", "put", "put", "put", "put", "put", "get", "get", "get", "get", "put", "put", "put", "put", "get", "get", "put", "get", "put", "put", "get", "get", "get", "get", "get", "get", "get", "get", "put", "get", "put", "get", "get", "put", "get", "put", "put", "put", "get", "put", "put", "put", "put", "put", "get", "put", "put", "get", "put", "get", "get", "get", "put", "put", "put", "put", "put", "get", "get", "put", "put", "put", "put", "put", "put", "put", "put", "put", "put", "get", "put", "put", "put", "put", "put", "put", "put", "get", "put", "put", "get", "get", "put", "put", "get", "put", "put", "get", "put", "put", "put", "put", "get", "get", "get", "put", "put", "put", "put", "get", "put", "get", "get", "get", "put", "get", "get"], [[29], [14, 3], [17], [32, 85], [25], [13], [39, 47], [24, 22], [22], [4, 49], [25], [34, 97], [6, 19], [9, 95], [28, 31], [22, 24], [9], [38, 24], [39, 74], [37, 10], [23], [39, 24], [14, 80], [23, 76], [23, 89], [9, 97], [38], [21], [14], [13, 57], [38, 19], [18], [5, 71], [5, 45], [23], [14, 80], [31, 11], [24, 6], [23, 31], [16, 36], [22, 90], [33], [7], [22, 78], [21, 27], [38], [18, 14], [9, 23], [16, 7], [10], [28, 69], [19], [14, 72], [13], [24], [21], [25], [1], [13], [20], [19], [2, 69], [35, 1], [8], [24], [36], [5, 10], [17, 28], [18, 99], [1, 63], [22], [18], [36], [0, 64], [14, 30], [30, 56], [7, 7], [21, 48], [34, 92], [8, 17], [27, 1], [21], [3], [28, 75], [12], [0], [24], [21, 22], [32, 5], [5], [18, 66], [36], [1], [34, 39], [33], [4, 59], [32, 43], [33, 12], [35], [18], [4, 79], [38], [31], [28], [39], [0], [26, 17], [10], [1], [5], [21], [27, 62], [13], [6, 33], [35], [24], [29, 76], [5], [18], [25, 83], [14], [3, 28], [23, 54], [20], [36, 22], [18, 92], [21], [18, 43], [6, 48], [6], [6, 25], [34], [7, 63], [4, 30], [9], [18, 30], [28, 86], [28, 17], [14, 68], [23], [39, 96], [23, 35], [3], [27], [4, 78], [5], [24], [5], [37], [17], [30, 88], [29], [21, 79], [2], [23], [1, 0], [4], [31, 67], [17], [16], [5], [27], [15], [24, 80], [9, 45], [0, 39], [27], [36], [29, 62], [38, 23], [37], [26, 41], [29], [9, 14], [5], [22, 3], [29], [23], [17], [26, 82], [28, 27], [0, 97], [8, 25], [10], [9], [28], [13], [35], [16], [2], [9], [11], [9, 0], [17], [36, 87], [17], [19, 18], [38, 65], [14], [17, 62], [24, 91], [19, 63], [22, 47], [17, 90], [9, 51], [9, 34], [16], [24], [8], [2, 27], [21, 80], [17, 25], [5], [17], [39, 55], [6, 40], [25], [14], [7, 35], [19, 28], [26], [28], [28], [19, 5], [30], [39, 12], [22], [5], [24], [20, 43], [6, 4], [22, 55], [18, 4], [33, 67], [22], [27, 66], [23, 99], [36], [25, 60], [4], [11], [20], [18], [16], [26], [27, 93], [13], [18], [3], [18], [15, 74], [30], [27, 94], [22, 95], [35], [34, 81], [13], [36], [26], [32], [20, 62], [39, 98], [39, 23], [36, 28], [16, 71], [3, 58], [32], [11], [22, 56], [19], [29], [17, 87], [25], [28, 3], [25, 37], [3, 23], [1, 36], [3, 28], [36], [15, 37], [31, 92], [24, 54], [21], [26, 83], [9], [36], [23, 18], [20], [28, 62], [38, 79], [6, 58], [29, 41], [24, 28], [29], [39, 79], [31], [26, 48], [14], [17], [38], [7, 73], [32], [1, 78], [23], [38, 46], [9, 21], [26], [31], [6, 6], [9], [19, 52], [28], [2, 92], [18], [7, 21], [18, 72], [1], [32, 67], [27], [27, 29], [12], [2, 13], [7, 14], [13, 56], [23, 56], [18, 79], [33], [6, 92], [20], [3], [9, 7], [16], [4, 90], [36], [39], [11, 48], [5], [22, 80], [21], [33], [22, 2], [39], [32, 38], [25, 27], [5, 10], [18, 42], [11, 47], [23, 36], [35], [26, 13], [4], [3, 62], [13, 94], [3, 24], [18], [9, 39], [12], [29], [2, 74], [11, 82], [19], [1], [37, 49], [32, 0], [12], [20], [24, 64], [15, 97], [7], [11, 13], [35, 82], [21], [16], [35], [13], [22, 41], [6], [36, 68], [10], [24, 99], [7, 50], [29, 84], [19], [2, 57], [35], [26], [25], [26, 92], [37, 18], [1, 76], [36, 63], [5, 12], [7], [23], [22, 94], [18, 30], [31, 59], [31, 94], [35, 32], [29], [17], [6], [36], [25, 55], [23, 64], [35, 99], [32, 41], [9], [2], [9, 64], [35], [20, 65], [22, 70], [21], [27], [32], [20], [27], [25], [20], [35], [11, 39], [2], [24, 25], [11], [38], [4, 47], [17], [5, 19], [35, 57], [18, 99], [14], [36, 50], [18, 64], [24, 16], [23, 73], [39, 36], [23], [13, 33], [1, 41], [16], [4, 57], [15], [3], [32], [36, 26], [34, 7], [14, 15], [26, 77], [16, 1], [6], [37], [24, 12], [22, 56], [11, 45], [25, 84], [14, 44], [13, 97], [39, 21], [27, 17], [22, 42], [15, 54], [8], [25, 73], [23, 32], [0, 31], [8, 30], [38, 76], [38, 73], [6, 1], [25], [20, 4], [2, 98], [5], [4], [5, 56], [15, 77], [20], [12, 49], [4, 26], [30], [38, 34], [29, 22], [19, 60], [37, 82], [4], [9], [15], [26, 98], [28, 14], [30, 69], [0, 11], [28], [11, 80], [17], [3], [12], [22, 78], [24], [4]]], expected: [-1, -1, -1, -1, -1, -1, 95, -1, 24, -1, 80, -1, 89, -1, -1, 19, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 78, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 19, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 30, -1, -1, 48, -1, 23, 54, -1, -1, -1, -1, -1, -1, -1, -1, -1, 35, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 35, -1, -1, 14, -1, -1, -1, -1, -1, 14, -1, -1, -1, 68, -1, -1, -1, -1, 25, -1, 68, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 34, -1, -1, -1, -1, 68, -1, 79, -1, 18, -1, -1, 21, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 82, -1, 92, -1, -1, -1, -1, -1, -1, 36, -1, -1, 92, -1, 39, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 46, -1, 68, 73, -1, -1, -1, -1, 92, -1, -1, -1, -1, -1, -1, -1, -1, 64, -1, -1, -1, -1, -1, -1, -1] }
  constraints:
    - "1 ≤ capacity ≤ 2000"
    - "1 ≤ operations ≤ 2000"
    - "0 ≤ key, value ≤ 10⁴"
  hints:
    - "To evict in O(1) you need the least-used keys at hand, and among them the oldest. What structure groups keys by use count?"
    - "Map each use count to an ordered set of keys (oldest first) and track the smallest count present. A use moves a key to the next count’s set."
    - "vals = {}; count = {}; groups = defaultdict(OrderedDict); low = 0; def touch(k): c = count[k]; del groups[c][k]; if not groups[c] and low == c: low += 1; count[k] = c + 1; groups[c + 1][k] = None; put new: if full: evict groups[low].popitem(last=False); vals[k] = v; count[k] = 1; groups[1][k] = None; low = 1"
  complexity: { time: "O(1) per operation", space: "O(capacity)" }
---
A feature store keeps popular entries in memory, up to capacity of them, and throws out whatever is used least often. Writing an entry ("put", [key, value]) or reading it successfully ("get", [key], answering -1 when absent) counts as one use. Adding a new entry to a full store first discards the entry with the lowest use count, choosing the one touched longest ago among equals. Report every read’s answer in order.

```
capacity = 2
ops      = ["put", "put", "get", "put", "get", "get", "put", "get", "get", "get"]
args     = [[1, 1], [2, 2], [1], [3, 3], [2], [3], [4, 4], [1], [3], [4]]
->  [1, -1, 3, -1, 3, 4]
```

Interviewers often ask for a class; here the calls arrive as two lists.
