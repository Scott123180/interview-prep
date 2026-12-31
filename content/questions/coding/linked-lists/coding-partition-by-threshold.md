---
id: coding-partition-by-threshold
title: Split a queue around a threshold
category: coding
subcategory: linked-lists
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [linked-list, partition]
why_asked: A stable partition with two dummy-headed lists, a pattern that shows tidy pointer handling.
signals:
  - Builds two lists (below, rest) with dummy heads
  - Keeps the original order within each part
  - Terminates the second list to avoid a cycle
  - O(n) time, O(1) extra space
pitfalls:
  - Forgets to end the second list and creates a cycle
  - Changes the relative order of nodes
follow_ups:
  - "Partition into three parts: below, equal, above."
  - Do it for an array in place. Can you keep it stable?
references:
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
  - title: Linked list
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Linked_list
    accessed: 2026-12-31
coding:
  signature: "partitionList(head: ListNode, threshold: int) -> ListNode"
  todo: "Put nodes with val < threshold first, keeping order in both parts."
  examples:
    - { args: [[1, 4, 3, 2, 5, 2], 3], expected: [1, 2, 2, 4, 3, 5] }
    - { args: [[2, 1], 2], expected: [1, 2] }
  hidden:
    - { name: "empty", args: [[], 1], expected: [] }
    - { name: "all below", args: [[1, 2, 3], 9], expected: [1, 2, 3] }
    - { name: "none below", args: [[5, 6, 7], 1], expected: [5, 6, 7] }
    - { name: "equal values stay behind", args: [[3, 3, 1], 3], expected: [1, 3, 3] }
    - { name: "negative values", args: [[0, -1, 5, -2], 0], expected: [-1, -2, 0, 5] }
    - { name: "long list", args: [[92, 22, 27, 96, 23, 42, 64, 24, 38, 76, 37, 25, 78, 13, 98, 97, 38, 5, 75, 9, 25, 22, 3, 99, 5, 90, 91, 22, 45, 39, 33, 14, 53, 23, 73, 42, 98, 85, 77, 3, 15, 49, 33, 86, 28, 96, 43, 100, 41, 24, 93, 54, 13, 97, 59, 18, 47, 10, 96, 76, 61, 76, 90, 84, 82, 1, 4, 48, 75, 58, 79, 95, 11, 38, 40, 27, 97, 85, 52, 87, 60, 23, 9, 91, 45, 74, 87, 6, 53, 21, 69, 80, 42, 16, 0, 52, 71, 7, 51, 64], 50], expected: [22, 27, 23, 42, 24, 38, 37, 25, 13, 38, 5, 9, 25, 22, 3, 5, 22, 45, 39, 33, 14, 23, 42, 3, 15, 49, 33, 28, 43, 41, 24, 13, 18, 47, 10, 1, 4, 48, 11, 38, 40, 27, 23, 9, 45, 6, 21, 42, 16, 0, 7, 92, 96, 64, 76, 78, 98, 97, 75, 99, 90, 91, 53, 73, 98, 85, 77, 86, 96, 100, 93, 54, 97, 59, 96, 76, 61, 76, 90, 84, 82, 75, 58, 79, 95, 97, 85, 52, 87, 60, 91, 74, 87, 53, 69, 80, 52, 71, 51, 64] }
  constraints:
    - "0 ≤ number of nodes ≤ 10⁴"
  hints:
    - "What if you built two separate lists as you walk, and joined them at the end?"
    - "Keep a dummy-headed list for values below the threshold and another for the rest. Append each node to one of them, then link the first list’s tail to the second’s head."
    - "low = lt = ListNode(); high = ht = ListNode(); for node: if node.val < threshold: lt.next = node; lt = node else: ht.next = node; ht = node; ht.next = None; lt.next = high.next; return low.next"
  complexity: { time: "O(n)", space: "O(1)" }
---
A job queue is a linked list of priorities. Move every node with a value below the threshold before all other nodes, keeping the original order within both groups. Return the head.

```
head      = [1, 4, 3, 2, 5, 2]
threshold = 3
->  [1, 2, 2, 4, 3, 5]

head      = [2, 1]
threshold = 2
->  [1, 2]
```

Tests write a list as the array of its values; an empty array is an empty list.
