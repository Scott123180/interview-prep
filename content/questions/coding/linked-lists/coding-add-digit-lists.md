---
id: coding-add-digit-lists
title: Add two numbers stored digit by digit
category: coding
subcategory: linked-lists
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [linked-list, math, carry]
why_asked: "Grade-school addition on lists: it tests the carry, lists of different lengths and the final carry digit."
signals:
  - Walks both lists together with a carry
  - Continues while either list or the carry remains
  - Builds the result with a dummy head
  - O(max(m, n))
pitfalls:
  - Converts to integers, which overflows for long numbers
  - Drops the final carry
  - Stops at the shorter list
follow_ups:
  - The digits are stored most significant first. What changes?
  - Subtract instead of add.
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
  signature: "addDigitLists(a: ListNode, b: ListNode) -> ListNode"
  todo: "Return the sum as a list of digits, least significant first."
  examples:
    - { args: [[2, 4, 3], [5, 6, 4]], expected: [7, 0, 8] }
    - { args: [[9, 9], [1]], expected: [0, 0, 1] }
  hidden:
    - { name: "zeros", args: [[0], [0]], expected: [0] }
    - { name: "different lengths", args: [[1, 2, 3], [9]], expected: [0, 3, 3] }
    - { name: "carry chain", args: [[9, 9, 9, 9], [1]], expected: [0, 0, 0, 0, 1] }
    - { name: "one empty", args: [[], [4, 2]], expected: [4, 2] }
    - { args: [[5], [5]], expected: [0, 1] }
    - { name: "very long numbers", args: [[7, 1, 5, 6, 3, 5, 6, 0, 5, 1, 8, 0, 9, 7, 1, 3, 0, 2, 1, 2, 8, 9, 4, 9, 2, 9, 1, 3, 5, 8, 0, 2, 2, 4, 9, 2, 7, 6, 7, 9, 8, 6, 6, 1, 7, 6, 8, 7, 5, 1, 7, 6, 4, 8, 6, 6, 6, 6, 7, 6, 8, 5, 0, 7, 4, 5, 5, 2, 4, 2, 5, 6, 2, 0, 5, 3, 7, 6, 2, 8, 7, 9, 5, 5, 1, 2, 6, 6, 5, 5, 1, 5, 1, 6, 0, 6, 2, 2, 0, 1, 0, 4, 1, 4, 5, 6, 7, 0, 9, 4, 7, 5, 8, 0, 1, 4, 3, 4, 2, 4, 4, 4, 6, 9, 6, 6, 9, 7, 0, 1, 0, 1, 0, 6, 1, 8, 4, 5, 0, 0, 3, 7, 8, 8, 5, 0, 1, 4, 4, 3, 5, 6, 0, 4, 6, 5, 9, 0, 4, 2, 6, 5, 6, 8, 5, 6, 2, 7, 8, 3, 2, 7, 4, 4, 1, 3, 3, 2, 9, 9, 1, 7, 6, 5, 0, 2, 6, 5, 3, 1, 1, 7, 8, 8, 7, 6, 8, 1, 0, 1, 6, 4, 6, 8, 5, 0, 5, 9, 1, 7, 7, 2, 9, 9, 3, 1, 0, 8, 8, 7, 1, 7, 3, 7, 8, 0, 2, 6, 3, 3, 6, 6, 6, 3, 4, 4, 3, 3, 9, 0, 8, 4, 4, 1, 2, 1, 7, 5, 7, 2, 9, 8, 6, 8, 0, 0, 6, 5, 4, 7, 1, 8, 3, 4, 3, 2, 7, 9, 4, 4, 3, 6, 9, 2, 8, 0, 0, 0, 5, 1, 1, 6, 4, 5, 6, 7, 9, 3, 2, 3, 2, 3, 4, 6, 8, 7, 8, 1, 6, 6], [3, 2, 7, 5, 4, 8, 9, 2, 1, 4, 7, 2, 5, 9, 2, 6, 0, 6, 4, 7, 0, 8, 2, 6, 9, 2, 0, 4, 3, 9, 7, 9, 6, 3, 7, 9, 3, 5, 6, 3, 7, 8, 1, 3, 5, 4, 9, 5, 7, 6, 4, 7, 3, 5, 0, 3, 5, 2, 2, 6, 6, 6, 5, 4, 9, 2, 2, 5, 3, 2, 4, 5, 5, 6, 6, 7, 6, 4, 1, 7, 1, 1, 1, 8, 2, 1, 1, 0, 4, 4, 8, 0, 4, 2, 8, 4, 5, 1, 6, 1, 9, 9, 5, 9, 7, 5, 4, 4, 7, 2, 8, 9, 8, 7, 9, 1, 9, 5, 2, 1, 2, 4, 1, 0, 6, 3, 7, 1, 7, 8, 3, 1, 4, 2, 1, 7, 4, 5, 5, 3, 6, 4, 1, 8, 0, 5, 3, 7, 7, 6, 1, 1, 4, 4, 9, 1, 8, 3, 4, 7, 7, 4, 2, 2, 6, 9, 0, 3, 7, 1, 7, 9, 3, 1, 7, 0, 2, 9, 9, 1, 1, 6, 9, 0, 2, 4, 2, 7, 1, 8, 1, 5, 7, 1, 3, 7, 8, 5, 5, 1, 0, 5, 8, 3, 9, 2, 7, 3, 1, 2, 1, 2, 1, 3, 2, 1, 0, 7, 0, 4, 0, 3, 7, 7, 1, 9, 3, 2, 4, 6, 9, 5, 6, 4, 0, 2, 1, 3, 7, 9, 5, 3, 5, 1, 7, 8, 9, 3, 6, 1]], expected: [0, 4, 2, 2, 8, 3, 6, 3, 6, 5, 5, 3, 4, 7, 4, 9, 0, 8, 5, 9, 8, 7, 7, 5, 2, 2, 2, 7, 8, 7, 8, 1, 9, 7, 6, 2, 1, 2, 4, 3, 6, 5, 8, 4, 2, 1, 8, 3, 3, 8, 1, 4, 8, 3, 7, 9, 1, 9, 9, 2, 5, 2, 6, 1, 4, 8, 7, 7, 7, 4, 9, 1, 8, 6, 1, 1, 4, 1, 4, 5, 9, 0, 7, 3, 4, 3, 7, 6, 9, 9, 9, 5, 5, 8, 8, 0, 8, 3, 6, 2, 9, 3, 7, 3, 3, 2, 2, 5, 6, 7, 5, 5, 7, 8, 0, 6, 2, 0, 5, 5, 6, 8, 7, 9, 2, 0, 7, 9, 7, 9, 3, 2, 4, 8, 2, 5, 9, 0, 6, 3, 9, 1, 0, 7, 6, 5, 4, 1, 2, 0, 7, 7, 4, 8, 5, 7, 7, 4, 8, 9, 3, 0, 9, 0, 2, 6, 3, 0, 6, 5, 9, 6, 8, 5, 8, 3, 5, 1, 9, 1, 3, 3, 6, 6, 2, 6, 8, 2, 5, 9, 2, 2, 6, 0, 1, 4, 7, 7, 5, 2, 6, 9, 4, 2, 5, 3, 2, 3, 3, 9, 8, 4, 0, 3, 6, 2, 0, 5, 9, 1, 2, 0, 1, 5, 0, 0, 6, 8, 7, 9, 5, 2, 3, 8, 4, 6, 4, 6, 6, 0, 4, 8, 9, 2, 9, 9, 6, 9, 3, 4, 9, 8, 6, 8, 0, 0, 6, 5, 4, 7, 1, 8, 3, 4, 3, 2, 7, 9, 4, 4, 3, 6, 9, 2, 8, 0, 0, 0, 5, 1, 1, 6, 4, 5, 6, 7, 9, 3, 2, 3, 2, 3, 4, 6, 8, 7, 8, 1, 6, 6] }
  constraints:
    - "0 ≤ digits per list ≤ 1000"
    - "Digits are 0-9; no leading zeros except the number 0"
  hints:
    - "Add digit by digit like on paper. What do you carry from one position to the next?"
    - "Walk both lists at once, adding the digits and the carry; write sum % 10 and carry sum // 10. Keep going while a list or the carry remains."
    - "dummy = tail = ListNode(); carry = 0; while a or b or carry: s = carry + (a.val if a else 0) + (b.val if b else 0); carry, d = divmod(s, 10); tail.next = ListNode(d); tail = tail.next; advance a, b; return dummy.next"
  complexity: { time: "O(max(m, n))", space: "O(max(m, n)) for the result" }
---
Two non-negative numbers are stored as linked lists of digits, least significant digit first (so 342 is [2, 4, 3]). Return their sum in the same form. Numbers can be far longer than 64 bits allow.

```
a = [2, 4, 3]
b = [5, 6, 4]
->  [7, 0, 8]

a = [9, 9]
b = [1]
->  [0, 0, 1]
```

Tests write a list as the array of its values; an empty array is an empty list.
