---
id: coding-balanced-brackets
title: Balanced brackets in a config file
category: coding
subcategory: stacks-queues
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [stack, strings, parsing]
why_asked: "The canonical stack problem: it checks you recognize last-opened, first-closed and handle the edge cases at both ends."
signals:
  - Pushes opening brackets and pops on a closing one, checking the pair matches
  - Fails on a closing bracket with an empty stack
  - Requires an empty stack at the end
  - Ignores characters that are not brackets, as the statement says
pitfalls:
  - Counts each bracket type separately, which accepts "([)]"
  - Forgets to check that the stack is empty at the end
  - Pops from an empty stack and crashes
follow_ups:
  - Report the position of the first error.
  - What is the fewest brackets to add to balance the text?
references:
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
  - title: Stack (abstract data type)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Stack_(abstract_data_type)
    accessed: 2026-12-31
coding:
  signature: "balancedBrackets(text: string) -> bool"
  todo: "Return true if (), [] and {} are balanced and properly nested."
  examples:
    - { args: ["{\"a\": [1, (2)]}"], expected: true }
    - { args: ["([)]"], expected: false }
  hidden:
    - { name: "empty text", args: [""], expected: true }
    - { name: "no brackets", args: ["key = value"], expected: true }
    - { name: "only opening", args: ["(["], expected: false }
    - { name: "closing first", args: [")("], expected: false }
    - { name: "deep nesting", args: ["(((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((())))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))"], expected: true }
    - { name: "extra closing", args: ["()]"], expected: false }
    - { args: ["{[()()]}[]"], expected: true }
    - { args: ["{[}]"], expected: false }
  constraints:
    - "0 ≤ len(text) ≤ 10⁴"
  hints:
    - "When you meet a closing bracket, which opening bracket must it match?"
    - "Push every opening bracket on a stack. On a closing one, the top of the stack must be its partner; pop it."
    - "pairs = {\")\": \"(\", \"]\": \"[\", \"}\": \"{\"}; stack = []; for c in text: if c in \"([{\": stack.append(c); elif c in pairs: if not stack or stack.pop() != pairs[c]: return False; return not stack"
  complexity: { time: "O(n)", space: "O(n)" }
---
A config file uses (), [] and {}. Return whether every bracket is closed by the matching kind, in the right order. Other characters do not matter.

```
text = "{\"a\": [1, (2)]}"
->  true

text = "([)]"
->  false
```
