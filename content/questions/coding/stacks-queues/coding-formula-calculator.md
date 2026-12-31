---
id: coding-formula-calculator
title: Calculator for + - and parentheses
category: coding
subcategory: stacks-queues
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [stack, parsing, expressions]
why_asked: "Parsing an infix expression by hand: it shows careful handling of signs, multi-digit numbers and nesting, a real skill for tooling work."
signals:
  - Keeps a running result and sign, and pushes them on "("
  - Handles unary minus such as "-(2 + 3)"
  - Reads multi-digit numbers and skips spaces
  - O(n) time, O(depth) space
pitfalls:
  - Uses the language’s eval
  - Treats a minus before a parenthesis as a binary operator with no left operand
  - Loses the sign when closing a parenthesis
follow_ups:
  - Add * and / with the usual precedence.
  - Support variables from a map.
references:
  - title: Algorithms, 4th edition
    author: Robert Sedgewick and Kevin Wayne
    publisher: Addison-Wesley
    year: 2011
  - title: Stack (abstract data type)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Stack_(abstract_data_type)
    accessed: 2026-12-31
coding:
  signature: "calculate(formula: string) -> long"
  todo: "Return the value of the formula."
  examples:
    - { args: ["1 + 1"], expected: 2 }
    - { args: [" 2-1 + 2 "], expected: 3 }
    - { args: ["(1+(4+5+2)-3)+(6+8)"], expected: 23 }
  hidden:
    - { name: "one number", args: ["42"], expected: 42 }
    - { name: "unary minus", args: ["-(2 + 3)"], expected: -5 }
    - { name: "nested signs", args: ["1-(-(2-3))"], expected: 0 }
    - { name: "big numbers", args: ["2147483647 + 2147483647"], expected: 4294967294 }
    - { name: "spaces only between", args: ["  7 - 10  "], expected: -3 }
    - { args: ["((3))-(1-(2+(4-5)))"], expected: 3 }
    - { args: ["10 - (2 + 3) - (4 - (1 + 1))"], expected: 3 }
  constraints:
    - "1 ≤ len(formula) ≤ 3 · 10⁵"
    - "Results fit in a 64-bit integer"
  hints:
    - "Without parentheses, you only need a running total and the sign of the next number. What do parentheses add?"
    - "On \"(\" save the total and the sign in front of it on a stack, then start a new total. On \")\" finish the inner total and combine it with what you saved."
    - "total = 0; sign = 1; num = 0; for c: digit: num = num * 10 + d; + or -: total += sign * num; num = 0; sign = ±1; \"(\": push(total, sign); total, sign = 0, 1; \")\": total += sign * num; num = 0; t, s = pop(); total = t + s * total; end: total += sign * num"
  complexity: { time: "O(n)", space: "O(depth of parentheses)" }
---
A spreadsheet cell holds a formula with non-negative integers, +, -, parentheses and spaces. A minus can also negate (as in "-(2+3)"). The formula is valid. Return its value without using eval.

```
formula = "1 + 1"
->  2

formula = " 2-1 + 2 "
->  3
```
