---
id: coding-non-adjacent-shifts
title: Best pay from shifts with no two in a row
category: coding
subcategory: dp
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [dp, arrays]
why_asked: The take-or-skip DP; it tests forming a recurrence from a constraint between neighbors.
signals:
  - Defines best(i) = max(best(i - 1), best(i - 2) + pay[i])
  - Uses two rolling variables
  - Handles one or two shifts
  - O(n) time, O(1) space
pitfalls:
  - Greedily takes every other shift
  - Indexes out of range for short lists
follow_ups:
  - The shifts form a circle (first and last are adjacent).
  - Return which shifts to take.
references:
  - title: Dynamic programming
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Dynamic_programming
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "bestShifts(pay: int[]) -> int"
  todo: "Return the most pay from shifts with no two consecutive ones."
  examples:
    - { args: [[1, 2, 3, 1]], expected: 4 }
    - { args: [[2, 7, 9, 3, 1]], expected: 12 }
  hidden:
    - { name: "empty", args: [[]], expected: 0 }
    - { name: "one shift", args: [[5]], expected: 5 }
    - { name: "two shifts", args: [[5, 9]], expected: 9 }
    - { name: "every other is wrong", args: [[2, 1, 1, 2]], expected: 4 }
    - { name: "zeros", args: [[0, 0, 0]], expected: 0 }
    - { args: [[6, 1, 1, 6, 1, 1, 6]], expected: 18 }
    - { name: "long row", args: [[238, 337, 79, 277, 258, 50, 335, 397, 34, 104, 347, 56, 77, 387, 36, 36, 268, 283, 30, 395, 114, 374, 387, 359, 69, 137, 315, 268, 80, 56, 125, 209, 90, 106, 119, 308, 220, 119, 367, 221, 334, 305, 94, 115, 329, 326, 364, 244, 167, 344, 325, 330, 241, 237, 313, 218, 121, 122, 370, 232, 100, 33, 190, 35, 278, 128, 384, 221, 398, 383, 78, 269, 59, 78, 260, 219, 45, 373, 320, 240, 229, 365, 399, 53, 217, 348, 373, 284, 69, 154, 339, 165, 289, 17, 129, 288, 102, 64, 321, 14, 275, 343, 317, 27, 249, 359, 42, 35, 253, 170, 241, 190, 265, 207, 112, 347, 170, 205, 15, 276, 22, 11, 187, 286, 332, 214, 31, 113, 237, 16, 127, 334, 88, 161, 241, 23, 149, 234, 278, 75, 293, 127, 170, 247, 284, 329, 78, 261, 65, 9, 312, 165, 392, 64, 108, 291, 359, 292, 199, 83, 341, 3, 287, 281, 278, 358, 77, 235, 41, 126, 306, 367, 392, 334, 340, 164, 355, 388, 325, 237, 265, 115, 44, 357, 76, 23, 92, 14, 90, 61, 287, 26, 305, 227, 136, 245, 0, 2, 23, 3, 321, 115, 174, 152, 138, 286, 339, 168, 134, 86, 390, 252, 101, 119, 311, 116, 259, 134, 284, 110, 20, 86, 102, 314, 157, 31, 378, 32, 34, 89, 0, 266, 256, 305, 102, 352, 154, 103, 391, 338, 293, 277, 113, 174, 164, 22, 79, 288, 280, 0, 311, 333, 127, 221, 264, 337, 222, 149, 234, 362, 291, 220, 107, 147, 75, 277, 15, 369, 291, 66, 63, 122, 136, 142, 90, 143, 28, 393, 197, 23, 322, 61, 216, 198, 353, 57, 251, 303, 158, 355, 107, 277, 134, 48, 327, 48, 102, 44, 64, 16, 341, 320, 359, 260, 269, 263, 64, 155, 208, 265, 261, 311, 320, 323, 258, 333, 386, 334, 210, 8, 234, 2, 324, 130, 309, 185, 134, 124, 7, 45, 76, 226, 134, 274, 185, 236, 2, 224, 361, 337, 285, 197, 363, 12, 117, 184, 396, 126, 151, 324, 99, 399, 76, 250, 368, 37, 342, 351, 121, 184, 268, 231, 168, 136, 15, 44, 277, 322, 269, 379, 397, 234, 20, 68, 216, 226, 148, 100, 141, 283, 58, 271, 205, 241, 248, 45, 267, 105, 280, 90, 87, 237, 237, 51, 26, 1, 323, 274, 25, 218, 45, 307, 145, 274, 194, 341, 102, 219, 392, 291, 29, 317, 129, 277, 190, 211, 124, 9, 218, 21, 286, 153, 361, 364, 227, 376, 28, 48, 274, 392, 116, 22, 117, 151, 100, 182, 263, 63, 15, 292, 164, 328, 272, 319, 292, 391, 334, 152, 178, 109, 177, 0, 332, 31, 213, 113, 337, 171, 391, 46, 146, 251, 244, 391, 84, 89, 214, 29, 192, 329, 93, 60, 175, 16, 334, 108, 212, 264, 307, 352, 138, 378, 127, 57, 266, 275, 176, 384, 210, 193, 295, 320, 344, 251, 78, 262, 23, 25, 30, 372]], expected: 58552 }
  constraints:
    - "0 ≤ len(pay) ≤ 10⁴"
    - "0 ≤ pay[i] ≤ 400"
  hints:
    - "For the last shift, you either take it or not. What does each choice leave you with?"
    - "best(i) = max(best(i - 1), best(i - 2) + pay[i]). You only need the last two values."
    - "take = skip = 0; for p in pay: take, skip = skip + p, max(take, skip); return max(take, skip)"
  complexity: { time: "O(n)", space: "O(1)" }
---
A contractor can take any of a row of shifts, each with a pay, but never two consecutive shifts. Return the most pay possible.

```
pay = [1, 2, 3, 1]
->  4

pay = [2, 7, 9, 3, 1]
->  12
```
