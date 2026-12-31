---
id: coding-drop-kth-from-end
title: Drop the k-th entry from the end
category: coding
subcategory: linked-lists
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [linked-list, two-pointers]
why_asked: Two pointers with a gap, plus the dummy node for removing the head; a small problem with two classic traps.
signals:
  - Advances a lead pointer k steps, then moves both until the lead ends
  - Uses a dummy node so removing the head needs no special case
  - One pass, O(1) space
  - Tests removing the only node and the head
pitfalls:
  - Fails when the node to remove is the head
  - Off by one in the gap
  - Counts the length in a first pass when one pass was asked
follow_ups:
  - Return the k-th node from the end without removing it.
  - Remove every k-th node.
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
  signature: "dropFromEnd(head: ListNode, k: int) -> ListNode"
  todo: "Remove the k-th node from the end and return the head."
  examples:
    - { args: [[1, 2, 3, 4, 5], 2], expected: [1, 2, 3, 5] }
    - { args: [[1], 1], expected: [] }
  hidden:
    - { name: "remove the head", args: [[1, 2], 2], expected: [2] }
    - { name: "remove the last", args: [[1, 2], 1], expected: [1] }
    - { name: "middle", args: [[7, 8, 9], 2], expected: [7, 9] }
    - { name: "long list head", args: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99], 100], expected: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99] }
    - { args: [[5, 6, 7, 8], 3], expected: [5, 7, 8] }
    - { name: "long list", args: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99], 33], expected: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99] }
  constraints:
    - "1 ≤ k ≤ number of nodes ≤ 10⁵"
  hints:
    - "If one pointer is k nodes ahead of another, where is the slower one when the leader reaches the end?"
    - "Start both at a dummy node before the head; move the lead k + 1 steps, then move both until the lead is past the end. Unlink the node after the slow pointer."
    - "dummy = ListNode(0, head); lead = slow = dummy; for _ in range(k + 1): lead = lead.next; while lead: lead = lead.next; slow = slow.next; slow.next = slow.next.next; return dummy.next"
  complexity: { time: "O(n)", space: "O(1)" }
---
Remove the k-th node from the end of a linked list (k = 1 is the last node) and return the head, in one pass. k is at most the length.

```
head = [1, 2, 3, 4, 5]
k    = 2
->  [1, 2, 3, 5]

head = [1]
k    = 1
->  []
```

Tests write a list as the array of its values; an empty array is an empty list.
