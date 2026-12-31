---
id: coding-smallest-after-removals
title: Smallest number after removing k digits
category: coding
subcategory: stacks-queues
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [monotonic-stack, greedy, strings]
why_asked: "A greedy choice made efficient with a monotonic stack: remove a digit whenever a smaller one follows it."
signals:
  - Pops larger digits while a smaller digit arrives and removals remain
  - Removes from the end if removals are left over
  - Strips leading zeros and returns "0" for an empty result
  - O(n) time
pitfalls:
  - Tries every combination of removals
  - Forgets leftover removals on an increasing number
  - Returns "" or "00" instead of "0"
follow_ups:
  - Return the largest number instead.
  - Choose k digits from two numbers to make the largest result.
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Greedy algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Greedy_algorithm
    accessed: 2026-12-31
coding:
  signature: "smallestAfterRemovals(digits: string, k: int) -> string"
  todo: "Return the smallest number left after removing exactly k digits, without leading zeros."
  examples:
    - { args: ["1432219", 3], expected: "1219" }
    - { args: ["10200", 1], expected: "200" }
  hidden:
    - { name: "remove everything", args: ["10", 2], expected: "0" }
    - { name: "nothing to remove", args: ["123", 0], expected: "123" }
    - { name: "increasing number", args: ["12345", 2], expected: "123" }
    - { name: "decreasing number", args: ["54321", 2], expected: "321" }
    - { name: "equal digits", args: ["1111", 2], expected: "11" }
    - { name: "zeros left", args: ["100", 1], expected: "0" }
    - { args: ["9876543210", 5], expected: "43210" }
    - { args: ["112", 1], expected: "11" }
  constraints:
    - "1 ≤ k ≤ len(digits) ≤ 10⁵"
    - "digits has no leading zeros unless it is \"0\""
  hints:
    - "Look at the first place where a digit is bigger than the one after it. What happens if you remove it?"
    - "Scan left to right with a stack; while the top is larger than the current digit and removals remain, pop it. Then remove leftover digits from the end."
    - "stack = []; for d in digits: while k and stack and stack[-1] > d: stack.pop(); k -= 1; stack.append(d); stack = stack[:len(stack) - k]; return \"\".join(stack).lstrip(\"0\") or \"0\""
  complexity: { time: "O(n)", space: "O(n)" }
---
A code is a string of digits. Remove exactly k digits so the remaining digits, in their order, form the smallest number. Return it without leading zeros, or "0" if nothing (or only zeros) is left.

```
digits = "1432219"
k      = 3
->  "1219"

digits = "10200"
k      = 1
->  "200"
```
