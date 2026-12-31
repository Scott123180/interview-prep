---
id: coding-power-mod
title: Large powers modulo a number
category: coding
subcategory: bit-math
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [math, bit-manipulation, exponentiation]
why_asked: "Exponentiation by squaring: O(log n) multiplications, with care to keep products in range."
signals:
  - Squares the base and halves the exponent each step
  - Multiplies into the result when the low bit is set
  - Reduces modulo after every multiplication
  - Handles exponent 0 and modulus 1
pitfalls:
  - Multiplies n times
  - Overflows before taking the modulus
  - Returns 1 when the modulus is 1
follow_ups:
  - Compute a modular inverse with it.
  - Raise a matrix to a power the same way.
references:
  - title: Exponentiation by squaring
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Exponentiation_by_squaring
    accessed: 2026-12-31
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
coding:
  signature: "powerMod(base: long, exponent: long, modulus: int) -> int"
  todo: "Return base^exponent mod modulus."
  examples:
    - { args: [2, 10, 1000], expected: 24 }
    - { args: [3, 0, 7], expected: 1 }
  hidden:
    - { name: "modulus one", args: [5, 3, 1], expected: 0 }
    - { name: "zero base", args: [0, 5, 7], expected: 0 }
    - { name: "zero to zero", args: [0, 0, 7], expected: 1 }
    - { name: "large exponent", args: [2, 1000000000000, 1000000007], expected: 959366170 }
    - { name: "large base", args: [123456789012, 98765, 1000000007], expected: 884873025 }
    - { args: [7, 13, 13], expected: 7 }
  constraints:
    - "0 ≤ base ≤ 10¹⁵"
    - "0 ≤ exponent ≤ 10¹⁵"
    - "1 ≤ modulus ≤ 2 · 10⁹"
  hints:
    - "x¹⁰⁰ = (x⁵⁰)². How many squarings do you need for exponent n?"
    - "Go through the exponent’s bits: square the base each step and multiply it into the result when the bit is 1, reducing modulo every time."
    - "result = 1 % m; b = base % m; e = exponent; while e: if e & 1: result = result * b % m; b = b * b % m; e >>= 1; return result"
  complexity: { time: "O(log exponent)", space: "O(1)" }
---
Return base raised to exponent, modulo modulus, for a non-negative base and exponent. Products must not overflow 64-bit integers, so reduce as you go (in JavaScript and TypeScript, use BigInt for the products).

```
base     = 2
exponent = 10
modulus  = 1000
->  24

base     = 3
exponent = 0
modulus  = 7
->  1
```
