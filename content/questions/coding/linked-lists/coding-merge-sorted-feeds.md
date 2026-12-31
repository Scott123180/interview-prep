---
id: coding-merge-sorted-feeds
title: Merge k sorted event feeds
category: coding
subcategory: linked-lists
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [linked-list, heap, merge]
why_asked: Merging sorted streams is everyday infrastructure (logs, timelines, external sort). It tests choosing a heap over repeated scans and handling many empty inputs.
signals:
  - Uses a min-heap of the current heads, O(N log k) for N nodes in k lists
  - Breaks ties so equal values do not compare node objects
  - Reuses the existing nodes instead of copying values
  - Handles no lists, empty lists and one list
  - Mentions divide and conquer pairwise merging as an alternative with the same bound
pitfalls:
  - Merges lists one after another into a growing result, O(N k)
  - Puts node objects in the heap without a tie-breaker, which fails in some languages
  - Forgets to push the next node of the list it just took from
follow_ups:
  - The feeds are too large for memory. How do you merge them from disk?
  - How would you merge pairwise instead of with a heap, and what does it cost?
  - What changes if the feeds keep growing while you merge?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Merge algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Merge_algorithm
    accessed: 2026-12-31
  - title: Heap (data structure)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Heap_(data_structure)
    accessed: 2026-12-31
coding:
  signature: "mergeFeeds(feeds: ListNode[]) -> ListNode"
  todo: "Return one sorted list holding every node."
  examples:
    - { args: [[[1, 4, 9], [2, 3], [5]]], expected: [1, 2, 3, 4, 5, 9] }
    - { args: [[[], [6]]], expected: [6] }
  hidden:
    - { name: "no lists", args: [[]], expected: [] }
    - { name: "only empty lists", args: [[[], []]], expected: [] }
    - { name: "one list", args: [[[1, 2, 3]]], expected: [1, 2, 3] }
    - { name: "equal values", args: [[[2, 2], [2], [1, 2]]], expected: [1, 2, 2, 2, 2] }
    - { args: [[[10, 20, 30], [15, 25], [5, 35]]], expected: [5, 10, 15, 20, 25, 30, 35] }
    - { name: "negative values", args: [[[-3, -1], [-2, 0]]], expected: [-3, -2, -1, 0] }
    - { args: [[[0, 7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77, 84, 91, 98, 105, 112, 119, 126, 133, 140, 147, 154, 161, 168, 175, 182, 189, 196, 203, 210, 217, 224, 231, 238, 245, 252, 259, 266, 273, 280, 287, 294], [1, 8, 15, 22, 29, 36, 43, 50, 57, 64, 71, 78, 85, 92, 99, 106, 113, 120, 127, 134, 141, 148, 155, 162, 169, 176, 183, 190, 197, 204, 211, 218, 225, 232, 239, 246, 253, 260, 267, 274, 281, 288, 295], [2, 9, 16, 23, 30, 37, 44, 51, 58, 65, 72, 79, 86, 93, 100, 107, 114, 121, 128, 135, 142, 149, 156, 163, 170, 177, 184, 191, 198, 205, 212, 219, 226, 233, 240, 247, 254, 261, 268, 275, 282, 289, 296], [3, 10, 17, 24, 31, 38, 45, 52, 59, 66, 73, 80, 87, 94, 101, 108, 115, 122, 129, 136, 143, 150, 157, 164, 171, 178, 185, 192, 199, 206, 213, 220, 227, 234, 241, 248, 255, 262, 269, 276, 283, 290, 297], [4, 11, 18, 25, 32, 39, 46, 53, 60, 67, 74, 81, 88, 95, 102, 109, 116, 123, 130, 137, 144, 151, 158, 165, 172, 179, 186, 193, 200, 207, 214, 221, 228, 235, 242, 249, 256, 263, 270, 277, 284, 291, 298], [5, 12, 19, 26, 33, 40, 47, 54, 61, 68, 75, 82, 89, 96, 103, 110, 117, 124, 131, 138, 145, 152, 159, 166, 173, 180, 187, 194, 201, 208, 215, 222, 229, 236, 243, 250, 257, 264, 271, 278, 285, 292, 299], [6, 13, 20, 27, 34, 41, 48, 55, 62, 69, 76, 83, 90, 97, 104, 111, 118, 125, 132, 139, 146, 153, 160, 167, 174, 181, 188, 195, 202, 209, 216, 223, 230, 237, 244, 251, 258, 265, 272, 279, 286, 293]]], expected: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299] }
  constraints:
    - "0 ≤ k ≤ 10⁴"
    - "0 ≤ total nodes ≤ 10⁴"
    - "Each list is sorted in non-decreasing order"
  hints:
    - "You only ever need to compare the first remaining node of each list. Which structure gives you the smallest of k values quickly?"
    - "Put each non-empty head in a min-heap keyed by value. Pop the smallest, append it to the result, and push its next node."
    - "heap = [(h.val, i, h) for i, h in enumerate(feeds) if h]; heapify; tail = dummy; while heap: v, i, n = pop; tail.next = n; tail = n; if n.next: push((n.next.val, i, n.next)); return dummy.next"
    - "Use the list index as a tie-breaker so two equal values never compare the nodes themselves."
  complexity: { time: "O(N log k) for N nodes in k lists", space: "O(k)" }
---
Each of k servers keeps its events as a linked list sorted by timestamp (the values). Merge all the lists into one sorted list and return its head. Some lists may be empty.

```
feeds = [[1, 4, 9], [2, 3], [5]]
->  [1, 2, 3, 4, 5, 9]

feeds = [[], [6]]
->  [6]
```

Tests write each list as the array of its values.
