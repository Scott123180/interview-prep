---
id: coding-postfix-calculator
title: Evaluate a postfix expression
category: coding
subcategory: stacks-queues
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [stack, parsing]
why_asked: "A practical stack exercise (calculators, bytecode): it checks operand order for - and / and the division rule."
signals:
  - Pushes numbers and applies operators to the two topmost values
  - "Pops in the right order: second popped is the left operand"
  - Truncates division toward zero as the statement says
  - Parses negative numbers as numbers, not operators
pitfalls:
  - Reverses the operands of - or /
  - Uses floor division and gets -7 / 2 wrong
  - Treats "-3" as an operator
follow_ups:
  - Convert an infix expression with precedence to postfix.
  - Report malformed input instead of crashing.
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
  signature: "evaluatePostfix(tokens: string[]) -> int"
  todo: "Return the value of the postfix expression."
  examples:
    - { args: [["2", "1", "+", "3", "*"]], expected: 9 }
    - { args: [["4", "13", "5", "/", "+"]], expected: 6 }
  hidden:
    - { name: "one number", args: [["42"]], expected: 42 }
    - { name: "subtraction order", args: [["10", "3", "-"]], expected: 7 }
    - { name: "division toward zero", args: [["-7", "2", "/"]], expected: -3 }
    - { name: "negative operand", args: [["3", "-4", "*"]], expected: -12 }
    - { args: [["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"]], expected: 22 }
    - { args: [["5", "1", "2", "+", "4", "*", "+", "3", "-"]], expected: 14 }
  constraints:
    - "1 ≤ len(tokens) ≤ 10⁴"
    - "Every intermediate value fits in a 32-bit integer"
    - "No division by zero"
  hints:
    - "When you reach an operator, where are its two operands?"
    - "Push numbers on a stack. For an operator, pop b then a and push a op b."
    - "for t in tokens: if t in \"+-*/\" and len(t) == 1: b = pop(); a = pop(); push(apply(a, b)) else: push(int(t)); return pop()"
    - "Truncate division toward zero: int(a / b), or sign-aware integer division."
  complexity: { time: "O(n)", space: "O(n)" }
---
A small rules engine stores formulas in postfix order: operands come before their operator, as in ["2", "1", "+", "3", "*"] for (2 + 1) × 3. Operators are + - * /; division truncates toward zero. The expression is valid. Return its value.

```
tokens = ["2", "1", "+", "3", "*"]
->  9

tokens = ["4", "13", "5", "/", "+"]
->  6
```
