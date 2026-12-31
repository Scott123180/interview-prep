---
id: coding-cheapest-cable-joins
title: Cheapest way to join cable pieces
category: coding
subcategory: heaps
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [heap, greedy]
why_asked: "A short greedy with a heap (the Huffman idea): always join the two shortest pieces. It checks you can justify the greedy choice."
signals:
  - Always joins the two shortest pieces using a min-heap
  - Explains why joining long pieces early costs more
  - Uses 64-bit totals
  - O(n log n)
pitfalls:
  - Sorts once and joins left to right, which is wrong after the first join
  - Overflows a 32-bit total
follow_ups:
  - How is this related to Huffman coding?
  - Join three pieces at a time.
references:
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
  - title: Heap (data structure)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Heap_(data_structure)
    accessed: 2026-12-31
coding:
  signature: "cheapestJoins(pieces: int[]) -> long"
  todo: "Return the least total cost to join all pieces into one."
  examples:
    - { args: [[4, 3, 2, 6]], expected: 29 }
    - { args: [[5]], expected: 0 }
  hidden:
    - { name: "two pieces", args: [[1, 2]], expected: 3 }
    - { name: "equal pieces", args: [[2, 2, 2, 2]], expected: 16 }
    - { args: [[1, 8, 3, 5]], expected: 30 }
    - { name: "long pieces", args: [[1000000000, 1000000000, 1000000000]], expected: 5000000000 }
    - { name: "many pieces", args: [[294, 81, 685, 744, 356, 749, 856, 123, 694, 566, 851, 969, 332, 814, 867, 830, 327, 624, 120, 888, 220, 840, 487, 841, 357, 411, 367, 491, 759, 802, 55, 977, 197, 470, 947, 878, 431, 131, 358, 261, 328, 614, 279, 578, 275, 518, 790, 217, 320, 437, 31, 289, 830, 675, 509, 418, 754, 999, 9, 251, 832, 344, 20, 367, 146, 267, 193, 90, 25, 8, 233, 459, 799, 121, 921, 996, 896, 22, 304, 119, 274, 669, 940, 863, 483, 502, 976, 854, 572, 352, 352, 901, 73, 653, 153, 671, 838, 225, 665, 534, 953, 101, 289, 818, 609, 232, 953, 61, 200, 154, 355, 184, 785, 757, 34, 794, 137, 473, 647, 398, 771, 311, 677, 440, 733, 64, 463, 106, 329, 996, 226, 971, 206, 730, 160, 358, 789, 513, 789, 52, 145, 776, 655, 181, 357, 768, 222, 373, 741, 541, 307, 467, 790, 727, 216, 160, 380, 388, 442, 110, 418, 740, 785, 837, 415, 630, 136, 310, 628, 645, 275, 706, 4, 790, 414, 391, 13, 126, 80, 391, 704, 178, 724, 900, 855, 233, 892, 154, 931, 194, 84, 323, 473, 129, 753, 227, 113, 120, 186, 387, 447, 730, 785, 873, 226, 17, 661, 785, 641, 310, 188, 512, 968, 261, 668, 198, 809, 229, 237, 868, 545, 979, 606, 40, 131, 660, 230, 545, 657, 731, 406, 310, 939, 174, 855, 337, 603, 508, 792, 1000, 831, 278, 549, 661, 558, 800, 918, 91, 514, 606, 825, 118, 129, 444, 867, 343, 677, 152, 954, 812, 963, 969, 480, 404, 492, 923, 630, 422, 715, 127, 422, 580, 496, 695, 311, 845, 219, 866, 221, 128, 442, 235, 402, 619, 54, 484, 166, 326, 723, 247, 196, 36, 643, 546, 488, 747, 29, 681, 510, 779]], expected: 1168685 }
    - { args: [[3, 3, 3]], expected: 15 }
  constraints:
    - "1 ≤ len(pieces) ≤ 10⁴"
    - "1 ≤ pieces[i] ≤ 10⁹"
  hints:
    - "Each piece’s length is paid again in every later join it takes part in. Which pieces should take part in the most joins?"
    - "Always join the two shortest pieces and put the result back. A min-heap gives the two shortest quickly."
    - "heapify(pieces); total = 0; while len(pieces) > 1: a = pop(); b = pop(); total += a + b; push(a + b); return total"
  complexity: { time: "O(n log n)", space: "O(n)" }
---
Joining two cable pieces of lengths a and b costs a + b and gives one piece of length a + b. Return the least total cost to join all pieces into one (0 for a single piece).

```
pieces = [4, 3, 2, 6]
->  29

pieces = [5]
->  0
```
