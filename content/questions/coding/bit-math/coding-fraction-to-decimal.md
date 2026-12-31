---
id: coding-fraction-to-decimal
title: Write a fraction as a decimal with repeats
category: coding
subcategory: bit-math
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [math, hashing, strings]
why_asked: "Long division with cycle detection: remembering where each remainder appeared finds the repeating part. Signs and zero are the traps."
signals:
  - Handles the sign separately and works with absolute values
  - Records the position of each remainder to find where repetition starts
  - Puts the repeating part in parentheses
  - Uses 64-bit values for the absolute value of the minimum int
pitfalls:
  - Uses floating point
  - Gets the sign wrong for a zero numerator
  - Overflows negating the smallest 32-bit integer
follow_ups:
  - Parse such a string back into a fraction.
  - How long can the repeating part be?
references:
  - title: Hash table
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Hash_table
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "fractionText(numerator: long, denominator: long) -> string"
  todo: "Return the decimal form, with any repeating part in parentheses."
  examples:
    - { args: [1, 2], expected: "0.5" }
    - { args: [2, 1], expected: "2" }
    - { args: [4, 333], expected: "0.(012)" }
  hidden:
    - { name: "zero numerator", args: [0, -5], expected: "0" }
    - { name: "negative result", args: [-50, 8], expected: "-6.25" }
    - { name: "both negative", args: [-1, -3], expected: "0.(3)" }
    - { name: "repeat after a prefix", args: [1, 6], expected: "0.1(6)" }
    - { name: "smallest int", args: [-2147483648, 1], expected: "-2147483648" }
    - { name: "long period", args: [1, 7], expected: "0.(142857)" }
    - { args: [22, 7], expected: "3.(142857)" }
  constraints:
    - "-2³¹ ≤ numerator, denominator < 2³¹"
    - "denominator ≠ 0"
    - "The result is at most 10⁴ characters"
  hints:
    - "Do the long division by hand. When does the sequence of digits start repeating?"
    - "Each digit depends only on the current remainder. When a remainder comes back, the digits since its first appearance repeat. Remember each remainder’s position."
    - "sign = \"-\" if numerator * denominator < 0 else \"\"; n, d = abs(numerator), abs(denominator); whole, r = divmod(n, d); if r == 0: return sign + str(whole); digits = []; seen = {}; while r and r not in seen: seen[r] = len(digits); r *= 10; digits.append(str(r // d)); r %= d; if r: insert \"(\" at seen[r] and append \")\""
  complexity: { time: "O(d) for denominator d", space: "O(d)" }
---
Return numerator / denominator as a decimal string. If the fractional part repeats, put the repeating digits in parentheses, for example 1/3 = "0.(3)" and 1/6 = "0.1(6)". Whole results have no decimal point.

```
numerator   = 1
denominator = 2
->  "0.5"

numerator   = 2
denominator = 1
->  "2"
```
