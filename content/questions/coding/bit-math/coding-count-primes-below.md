---
id: coding-count-primes-below
title: How many primes are below n
category: coding
subcategory: bit-math
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [math, sieve]
why_asked: The sieve of Eratosthenes; it tests starting at p² and stepping by p, and knowing the O(n log log n) bound.
signals:
  - Uses a sieve rather than testing each number
  - Starts crossing out at p · p
  - Stops at √n
  - States O(n log log n) time
pitfalls:
  - Trial-divides every number, O(n √n)
  - Counts n itself or 1 as prime
follow_ups:
  - List the primes in a range [a, b] for large a.
  - Use less memory with a bit array.
references:
  - title: Sieve of Eratosthenes
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Sieve_of_Eratosthenes
    accessed: 2026-12-31
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
coding:
  signature: "primesBelow(n: int) -> int"
  todo: "Return the number of primes strictly less than n."
  examples:
    - { args: [10], expected: 4 }
    - { args: [0], expected: 0 }
  hidden:
    - { name: "one", args: [1], expected: 0 }
    - { name: "two", args: [2], expected: 0 }
    - { name: "three", args: [3], expected: 1 }
    - { name: "hundred", args: [100], expected: 25 }
    - { name: "million", args: [1000000], expected: 78498 }
    - { args: [5000], expected: 669 }
  constraints:
    - "0 ≤ n ≤ 5 · 10⁶"
  hints:
    - "Instead of testing each number, what if you crossed out multiples of each prime?"
    - "Sieve: mark 0 and 1 not prime; for each p up to √n still marked, cross out p², p² + p, … ."
    - "if n < 3: return 0; is_p = [True] * n; is_p[0] = is_p[1] = False; for p in range(2, isqrt(n - 1) + 1): if is_p[p]: for m in range(p * p, n, p): is_p[m] = False; return sum(is_p)"
  complexity: { time: "O(n log log n)", space: "O(n)" }
---
Return how many prime numbers are strictly less than n.

```
n = 10
->  4

n = 0
->  0
```
