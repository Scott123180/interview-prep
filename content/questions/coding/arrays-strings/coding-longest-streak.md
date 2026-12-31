---
id: coding-longest-streak
title: Longest streak of consecutive days
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [hashing, sets]
why_asked: Sorting gives O(n log n); the hash-set idea of starting only at the beginning of a run gives O(n). It tests whether you can find and argue the linear solution.
signals:
  - Puts the values in a set and starts counting only from values whose predecessor is missing
  - Explains why the total work is O(n) despite the inner loop
  - Handles duplicates and an empty list
  - Mentions the sorting alternative and its cost
pitfalls:
  - Starts a count from every value, O(n²) in the worst case
  - Counts duplicates as part of the streak
follow_ups:
  - Return the streak itself, not only its length.
  - The days arrive one at a time. How do you keep the longest streak up to date?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Hash table
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Hash_table
    accessed: 2026-12-31
coding:
  signature: "longestStreak(days: int[]) -> int"
  todo: "Return the length of the longest run of consecutive day numbers."
  examples:
    - { args: [[100, 4, 200, 1, 3, 2]], expected: 4 }
    - { args: [[7, 7, 8]], expected: 2 }
  hidden:
    - { name: "no days", args: [[]], expected: 0 }
    - { name: "one day", args: [[5]], expected: 1 }
    - { name: "negative days", args: [[-2, -1, 0, 2]], expected: 3 }
    - { name: "all the same", args: [[3, 3, 3]], expected: 1 }
    - { args: [[10, 5, 12, 3, 55, 30, 4, 11, 2]], expected: 4 }
    - { name: "a long run", args: [[250, 83, 353, 25, 152, 107, 471, 415, 403, 348, 34, 163, 113, 87, 302, 491, 133, 432, 6, 224, 142, 425, 394, 400, 128, 50, 324, 226, 335, 45, 21, 119, 85, 349, 131, 356, 116, 240, 257, 245, 7, 440, 334, 60, 254, 449, 47, 442, 328, 18, 457, 378, 160, 385, 455, 265, 68, 371, 401, 118, 337, 482, 171, 91, 148, 428, 194, 106, 424, 203, 27, 389, 327, 20, 164, 23, 67, 388, 58, 278, 137, 357, 17, 168, 158, 193, 82, 271, 331, 232, 269, 414, 222, 54, 55, 172, 43, 12, 66, 191, 498, 16, 311, 35, 365, 423, 289, 433, 418, 111, 182, 122, 10, 387, 40, 103, 360, 259, 120, 180, 493, 144, 308, 63, 411, 391, 52, 461, 315, 169, 476, 459, 124, 192, 297, 410, 143, 184, 188, 225, 56, 135, 285, 11, 108, 233, 132, 364, 314, 408, 309, 393, 381, 279, 317, 42, 32, 286, 296, 301, 2, 307, 396, 61, 181, 4, 435, 251, 159, 48, 28, 15, 384, 430, 422, 149, 470, 206, 79, 305, 441, 170, 451, 123, 105, 114, 397, 377, 248, 64, 467, 230, 36, 207, 150, 342, 359, 94, 95, 256, 115, 199, 31, 338, 65, 294, 218, 173, 453, 266, 416, 431, 112, 73, 161, 244, 287, 392, 499, 59, 465, 237, 483, 402, 234, 238, 72, 417, 283, 351, 228, 223, 446, 452, 217, 462, 438, 260, 243, 185, 274, 290, 80, 486, 464, 84, 406, 141, 138, 421, 472, 213, 466, 14, 343, 454, 479, 373, 46, 37, 272, 273, 261, 282, 145, 62, 313, 267, 323, 204, 456, 444, 38, 361, 1, 22, 340, 281, 146, 51, 284, 69, 376, 121, 379, 99, 126, 93, 13, 291, 88, 90, 295, 333, 448, 325, 316, 427, 346, 412, 179, 151, 352, 134, 488, 300, 102, 167, 139, 212, 39, 109, 236, 426, 264, 235, 298, 375, 57, 358, 26, 405, 263, 344, 355, 429, 275, 200, 178, 436, 468, 187, 473, 372, 136, 104, 366, 445, 220, 489, 330, 75, 70, 347, 89, 420, 270, 210, 41, 367, 227, 242, 443, 434, 306, 253, 374, 339, 8, 175, 407, 154, 96, 53, 310, 78, 383, 369, 341, 477, 205, 98, 140, 166, 165, 19, 5, 277, 336, 129, 74, 319, 29, 33, 321, 320, 101, 494, 475, 304, 0, 196, 247, 190, 350, 44, 487, 490, 156, 362, 100, 419, 299, 370, 460, 255, 326, 201, 354, 478, 399, 198, 484, 208, 71, 97, 127, 86, 292, 480, 497, 463, 76, 110, 176, 174, 24, 239, 219, 9, 130, 215, 258, 329, 404, 195, 246, 495, 3, 492, 345, 157, 125, 293, 49, 363, 92, 186, 390, 216, 496, 322, 183, 262, 155, 197, 231, 153, 209, 229, 147, 413, 447, 395, 318, 30, 249, 276, 280, 211, 458, 189, 439, 437, 214, 202, 398, 303, 81, 288, 382, 268, 485, 368, 409, 312, 162, 241, 332, 380, 117, 386, 221, 469, 177, 450, 252, 481, 474, 77]], expected: 500 }
    - { args: [[1, 9, 3, 10, 4, 20, 2]], expected: 4 }
  constraints:
    - "0 ≤ len(days) ≤ 10⁵"
    - "-10⁹ ≤ days[i] ≤ 10⁹"
  hints:
    - "Sorting works in O(n log n). With a set of the days, how can you tell that a day starts a run?"
    - "A day d starts a run if d - 1 is not in the set. From each start, count d + 1, d + 2… while they are in the set."
    - "have = set(days); best = 0; for d in have: if d - 1 not in have: n = 1; while d + n in have: n += 1; best = max(best, n); return best"
  complexity: { time: "O(n)", space: "O(n)" }
---
A habit app stores the day numbers on which a person practiced, in no order and possibly with repeats. Return the length of the longest run of consecutive days.

```
days = [100, 4, 200, 1, 3, 2]
->  4

days = [7, 7, 8]
->  2
```
