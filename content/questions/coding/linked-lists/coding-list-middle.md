---
id: coding-list-middle
title: Middle of a playlist
category: coding
subcategory: linked-lists
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [linked-list, fast-slow-pointers]
why_asked: Introduces fast and slow pointers, the trick behind cycle detection and list splitting, in its simplest form.
signals:
  - Moves a slow pointer one step and a fast pointer two steps
  - Returns the second middle for an even length as stated
  - One pass, O(1) space
  - Tests lengths 1 and 2
pitfalls:
  - Counts the length and walks again, fine but not what the follow-ups need
  - Returns the first middle for an even length
follow_ups:
  - Return the first middle instead.
  - Split the list into two halves.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Linked list
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Linked_list
    accessed: 2026-12-31
coding:
  signature: "listMiddle(head: ListNode) -> ListNode"
  todo: "Return the middle node (the second middle for an even length)."
  examples:
    - { args: [[1, 2, 3, 4, 5]], expected: [3, 4, 5] }
    - { args: [[1, 2, 3, 4, 5, 6]], expected: [4, 5, 6] }
  hidden:
    - { name: "one track", args: [[9]], expected: [9] }
    - { name: "two tracks", args: [[1, 2]], expected: [2] }
    - { name: "three tracks", args: [[7, 8, 9]], expected: [8, 9] }
    - { name: "empty playlist", args: [[]], expected: [] }
    - { args: [[10, 20, 30, 40]], expected: [30, 40] }
    - { name: "long playlist", args: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99]], expected: [50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99] }
  constraints:
    - "0 ≤ number of nodes ≤ 10⁵"
  hints:
    - "If one runner moves twice as fast as another, where is the slow one when the fast one finishes?"
    - "Move slow by one and fast by two while fast and fast.next exist. Slow is then at the middle."
    - "slow = fast = head; while fast and fast.next: slow = slow.next; fast = fast.next.next; return slow"
  complexity: { time: "O(n)", space: "O(1)" }
---
A playlist is a singly linked list of track ids. Return the middle node; with an even number of tracks, return the second of the two middle ones. The result is shown as the list from that node on.

```
head = [1, 2, 3, 4, 5]
->  [3, 4, 5]

head = [1, 2, 3, 4, 5, 6]
->  [4, 5, 6]
```

Tests write a list as the array of its values; an empty array is an empty list.
