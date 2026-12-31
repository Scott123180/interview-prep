---
id: coding-reverse-list
title: Reverse a linked list
category: coding
subcategory: linked-lists
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [linked-list, pointers]
why_asked: "The smallest real pointer problem: it shows whether you can change links in place without losing the rest of the list, and whether you test the empty and one-node cases."
signals:
  - Keeps three pointers (previous, current, next) and explains why each is needed
  - Reverses in place in O(n) time and O(1) extra space
  - Checks the empty list and a single node before running the loop
  - Can also give the recursive version and its O(n) stack cost
pitfalls:
  - Overwrites next before saving it and loses the rest of the list
  - Returns the old head instead of the new one
  - Builds a new list or an array copy when asked to reverse in place
follow_ups:
  - Reverse only the nodes between positions m and n.
  - Reverse the list in groups of k nodes.
  - Do it recursively. What does that cost in stack space?
references:
  - title: The Guerrilla Guide to Interviewing (version 3.0)
    author: Joel Spolsky
    year: 2006
    url: https://www.joelonsoftware.com/2006/10/25/the-guerrilla-guide-to-interviewing-version-30/
    accessed: 2026-12-31
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
  - title: Linked list
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Linked_list
    accessed: 2026-12-31
coding:
  signature: "reverseList(head: ListNode) -> ListNode"
  todo: "Return the head of the reversed list."
  examples:
    - { args: [[4, 8, 15, 16]], expected: [16, 15, 8, 4] }
    - { args: [[1, 2]], expected: [2, 1] }
  hidden:
    - { name: "empty list", args: [[]], expected: [] }
    - { name: "one node", args: [[7]], expected: [7] }
    - { args: [[3, 3, 1]], expected: [1, 3, 3] }
    - { name: "negative values", args: [[-5, 0, 5]], expected: [5, 0, -5] }
    - { args: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]], expected: [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] }
    - { name: "long list", args: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99]], expected: [99, 98, 97, 96, 95, 94, 93, 92, 91, 90, 89, 88, 87, 86, 85, 84, 83, 82, 81, 80, 79, 78, 77, 76, 75, 74, 73, 72, 71, 70, 69, 68, 67, 66, 65, 64, 63, 62, 61, 60, 59, 58, 57, 56, 55, 54, 53, 52, 51, 50, 49, 48, 47, 46, 45, 44, 43, 42, 41, 40, 39, 38, 37, 36, 35, 34, 33, 32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] }
    - { args: [[9, 8, 7, 6, 5, 4]], expected: [4, 5, 6, 7, 8, 9] }
  constraints:
    - "0 ≤ number of nodes ≤ 5000"
    - "-10⁴ ≤ val ≤ 10⁴"
  hints:
    - "Walk the list once. When you visit a node, which way should its next pointer point afterwards?"
    - "Keep the node before the current one. Save current.next, point current.next back at the previous node, then step both forward."
    - "prev = None; cur = head; while cur: nxt = cur.next; cur.next = prev; prev = cur; cur = nxt; return prev"
  complexity: { time: "O(n)", space: "O(1)" }
---
A singly linked list holds the steps of an undo history, newest last. Reverse the list in place so the newest step comes first, and return the new head.

```
head = [4, 8, 15, 16]
->  [16, 15, 8, 4]

head = [1, 2]
->  [2, 1]
```

Tests write a list as the array of its values; an empty array is an empty list (no head node).
