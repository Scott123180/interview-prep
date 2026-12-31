---
id: coding-reverse-in-batches
title: Reverse a list in batches of k
category: coding
subcategory: linked-lists
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [linked-list, reverse, pointers]
why_asked: "The hardest common pointer problem: each batch is reversed and reconnected, and the short last batch is left alone."
signals:
  - Checks that k nodes remain before reversing a batch
  - Reverses the batch and reconnects the previous tail to the new batch head
  - Leaves a final batch shorter than k in order
  - O(n) time, O(1) space
pitfalls:
  - Reverses the short last batch
  - Loses the connection between batches
  - Uses recursion with O(n / k) stack without saying so
follow_ups:
  - Reverse the short last batch too.
  - Reverse every other batch only.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
coding:
  signature: "reverseBatches(head: ListNode, k: int) -> ListNode"
  todo: "Reverse every full batch of k nodes and return the head."
  examples:
    - { args: [[1, 2, 3, 4, 5], 2], expected: [2, 1, 4, 3, 5] }
    - { args: [[1, 2, 3, 4, 5], 3], expected: [3, 2, 1, 4, 5] }
  hidden:
    - { name: "k is 1", args: [[1, 2, 3], 1], expected: [1, 2, 3] }
    - { name: "k is the length", args: [[1, 2, 3], 3], expected: [3, 2, 1] }
    - { name: "k above the length", args: [[1, 2], 5], expected: [1, 2] }
    - { name: "empty", args: [[], 2], expected: [] }
    - { name: "exact batches", args: [[1, 2, 3, 4, 5, 6], 2], expected: [2, 1, 4, 3, 6, 5] }
    - { args: [[1, 2, 3, 4, 5, 6, 7, 8], 3], expected: [3, 2, 1, 6, 5, 4, 7, 8] }
    - { name: "long list", args: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99], 7], expected: [6, 5, 4, 3, 2, 1, 0, 13, 12, 11, 10, 9, 8, 7, 20, 19, 18, 17, 16, 15, 14, 27, 26, 25, 24, 23, 22, 21, 34, 33, 32, 31, 30, 29, 28, 41, 40, 39, 38, 37, 36, 35, 48, 47, 46, 45, 44, 43, 42, 55, 54, 53, 52, 51, 50, 49, 62, 61, 60, 59, 58, 57, 56, 69, 68, 67, 66, 65, 64, 63, 76, 75, 74, 73, 72, 71, 70, 83, 82, 81, 80, 79, 78, 77, 90, 89, 88, 87, 86, 85, 84, 97, 96, 95, 94, 93, 92, 91, 98, 99] }
  constraints:
    - "0 ≤ number of nodes ≤ 5000"
    - "1 ≤ k ≤ 5000"
  hints:
    - "Handle one batch at a time. Before reversing a batch, what must you check?"
    - "Keep the node before the batch (start with a dummy). Check that k nodes follow it; reverse them; connect the node before to the new first node, and the old first node to what follows."
    - "dummy = ListNode(0, head); before = dummy; while True: check k nodes after before, else break; prev, cur = None, before.next; for _ in range(k): cur.next, prev, cur = prev, cur, cur.next; first = before.next; before.next = prev; first.next = cur; before = first"
  complexity: { time: "O(n)", space: "O(1)" }
---
Reverse the nodes of a linked list k at a time and return the head. If the number of nodes left at the end is less than k, leave them as they are. Change links, not values.

```
head = [1, 2, 3, 4, 5]
k    = 2
->  [2, 1, 4, 3, 5]

head = [1, 2, 3, 4, 5]
k    = 3
->  [3, 2, 1, 4, 5]
```

Tests write a list as the array of its values; an empty array is an empty list.
