---
id: coding-expand-repeats
title: Expand a compressed template
category: coding
subcategory: stacks-queues
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [stack, strings, parsing]
why_asked: Nested structure parsing with a stack (or recursion), with multi-digit counts as the usual trap.
signals:
  - Pushes the current text and count on "[" and pops on "]"
  - Reads counts with more than one digit
  - Handles nesting and letters outside brackets
  - States the time in terms of the output length
pitfalls:
  - Reads only one digit of the count
  - Loses the text before a bracket when entering it
follow_ups:
  - Return only the k-th character of the result without building it.
  - Compress a string into this format.
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Stack (abstract data type)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Stack_(abstract_data_type)
    accessed: 2026-12-31
coding:
  signature: "expandTemplate(compressed: string) -> string"
  todo: "Return the template with every k[text] replaced by text repeated k times."
  examples:
    - { args: ["3[ab]2[c]"], expected: "abababcc" }
    - { args: ["2[x3[y]]"], expected: "xyyyxyyy" }
  hidden:
    - { name: "no brackets", args: ["plain"], expected: "plain" }
    - { name: "text around", args: ["a2[b]c"], expected: "abbc" }
    - { name: "two-digit count", args: ["10[z]"], expected: "zzzzzzzzzz" }
    - { name: "one repetition", args: ["1[abc]"], expected: "abc" }
    - { name: "deep nesting", args: ["2[2[2[q]]]"], expected: "qqqqqqqq" }
    - { args: ["ab3[cd]ef2[g1[h]]"], expected: "abcdcdcdefghgh" }
  constraints:
    - "1 ≤ len(template) ≤ 100"
    - "The expanded text has at most 10⁵ characters"
  hints:
    - "When you see \"[\", you start a new piece of text. What must you remember about the text and count so far?"
    - "On \"[\" push (text so far, count) and start fresh. On \"]\" pop them and set text = previous + count × current."
    - "stack = []; cur = \"\"; num = 0; for c in t: if digit: num = num * 10 + int(c); elif c == \"[\": stack.append((cur, num)); cur, num = \"\", 0; elif c == \"]\": prev, k = stack.pop(); cur = prev + cur * k; else: cur += c; return cur"
  complexity: { time: "O(output length)", space: "O(output length)" }
---
A template repeats parts with the form k[text], meaning text written k times; parts can be nested. Counts are positive integers and the template is well formed. Return the expanded text.

```
compressed = "3[ab]2[c]"
->  "abababcc"

compressed = "2[x3[y]]"
->  "xyyyxyyy"
```
