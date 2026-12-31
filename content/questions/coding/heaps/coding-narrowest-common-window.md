---
id: coding-narrowest-common-window
title: Narrowest range touching every sensor
category: coding
subcategory: heaps
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [heap, sliding-window, merge]
why_asked: A heap over k sorted lists combined with a sliding window; it tests juggling a current maximum with a heap minimum.
signals:
  - Keeps one value per list in a min-heap and tracks the current maximum
  - Advances the list that holds the minimum
  - Stops when any list runs out
  - O(N log k), breaks ties by the smaller start
pitfalls:
  - Tries every pair of values as range ends
  - Advances the list with the maximum instead
  - Continues after a list is exhausted
follow_ups:
  - Return which reading from each sensor is used.
  - The lists are streams. What can you report?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Heap (data structure)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Heap_(data_structure)
    accessed: 2026-12-31
coding:
  signature: "narrowestRange(readings: int[][]) -> int[]"
  todo: "Return the smallest [lo, hi] containing at least one value of every list."
  examples:
    - { args: [[[4, 10, 15, 24, 26], [0, 9, 12, 20], [5, 18, 22, 30]]], expected: [20, 24] }
    - { args: [[[1, 2, 3], [1, 2, 3], [1, 2, 3]]], expected: [1, 1] }
  hidden:
    - { name: "one list", args: [[[5, 8]]], expected: [5, 5] }
    - { name: "disjoint lists", args: [[[1, 2], [10, 11]]], expected: [2, 10] }
    - { name: "one value each", args: [[[3], [7], [5]]], expected: [3, 7] }
    - { name: "negative values", args: [[[-10, -5], [-6, 0]]], expected: [-6, -5] }
    - { args: [[[1, 9], [4, 12], [7, 10, 16]]], expected: [9, 12] }
    - { name: "many sensors", args: [[[21, 33, 35, 53, 112, 156, 185, 216, 249, 256, 267, 309, 316, 321, 327, 341, 379, 442, 453, 479, 546, 571, 577, 612, 617, 625, 639, 647, 681, 701, 707, 736, 738, 765, 824, 849, 867, 870, 907, 951], [6, 43, 74, 89, 102, 128, 147, 150, 152, 154, 176, 195, 196, 212, 216, 238, 260, 329, 342, 361, 368, 375, 377, 390, 433, 490, 575, 576, 585, 598, 630, 654, 688, 695, 696, 748, 856, 870, 871, 893], [7, 27, 45, 68, 85, 118, 185, 214, 237, 296, 354, 406, 426, 437, 457, 486, 491, 505, 514, 517, 532, 538, 595, 608, 645, 659, 665, 670, 697, 762, 843, 850, 852, 865, 867, 886, 938, 944, 960, 998], [39, 49, 62, 147, 159, 174, 187, 212, 300, 310, 329, 343, 377, 395, 401, 410, 416, 427, 442, 478, 508, 578, 600, 636, 652, 655, 669, 680, 688, 703, 736, 738, 751, 760, 827, 840, 863, 901, 915, 922], [22, 43, 76, 86, 118, 190, 215, 228, 246, 258, 282, 296, 324, 352, 406, 417, 467, 468, 497, 549, 576, 595, 656, 679, 711, 715, 729, 750, 840, 861, 871, 880, 891, 896, 907, 916, 923, 957, 969, 998], [75, 100, 128, 138, 144, 152, 157, 204, 237, 286, 302, 307, 310, 311, 319, 352, 369, 444, 462, 468, 496, 551, 570, 574, 578, 591, 599, 602, 611, 614, 626, 646, 670, 676, 724, 866, 869, 921, 968, 977], [15, 44, 95, 110, 113, 163, 168, 181, 183, 188, 226, 263, 273, 333, 334, 359, 379, 381, 397, 445, 489, 527, 574, 631, 644, 663, 688, 731, 737, 746, 772, 806, 807, 823, 831, 844, 875, 889, 956, 979], [7, 29, 42, 100, 171, 176, 224, 243, 274, 286, 297, 311, 322, 323, 364, 385, 414, 517, 595, 610, 613, 619, 624, 632, 662, 663, 671, 708, 769, 781, 793, 811, 819, 831, 832, 836, 844, 866, 879, 973], [3, 52, 53, 56, 84, 97, 126, 167, 186, 230, 263, 338, 339, 347, 356, 397, 412, 426, 533, 563, 569, 605, 620, 628, 647, 654, 670, 677, 680, 717, 738, 757, 762, 769, 788, 800, 810, 812, 961, 962], [48, 54, 74, 79, 122, 132, 150, 163, 171, 198, 204, 205, 213, 246, 305, 313, 347, 388, 418, 428, 465, 632, 633, 651, 665, 699, 700, 711, 753, 759, 777, 786, 825, 830, 898, 919, 924, 934, 978, 992], [13, 36, 60, 61, 148, 194, 237, 249, 260, 278, 283, 289, 309, 312, 323, 335, 348, 373, 376, 399, 408, 434, 558, 576, 583, 624, 651, 666, 721, 740, 770, 777, 801, 915, 931, 956, 969, 985, 995, 996], [41, 42, 46, 70, 107, 114, 211, 217, 243, 265, 297, 309, 348, 439, 448, 455, 465, 487, 511, 515, 546, 559, 622, 630, 647, 745, 757, 798, 799, 825, 837, 839, 840, 886, 902, 908, 916, 921, 935, 946], [4, 17, 19, 29, 49, 92, 97, 98, 128, 129, 133, 196, 223, 236, 237, 288, 294, 319, 335, 344, 349, 378, 462, 472, 476, 491, 509, 514, 565, 658, 753, 866, 877, 894, 899, 933, 941, 950, 976, 986], [9, 19, 23, 167, 178, 234, 255, 261, 278, 315, 320, 335, 388, 390, 404, 428, 430, 447, 486, 508, 522, 531, 545, 555, 620, 623, 689, 693, 755, 764, 768, 795, 817, 849, 876, 900, 922, 926, 964, 972], [30, 69, 83, 85, 113, 181, 185, 192, 213, 258, 260, 266, 314, 349, 365, 368, 376, 380, 412, 424, 434, 438, 536, 544, 570, 572, 585, 606, 627, 653, 656, 682, 710, 739, 770, 806, 808, 828, 842, 990]]], expected: [212, 237] }
  constraints:
    - "1 ≤ number of lists ≤ 3500"
    - "1 ≤ len(list) ≤ 50"
    - "Each list is sorted"
  hints:
    - "Take the first value of each list. That range covers everyone. How could it get narrower?"
    - "Only raising the minimum can narrow it, so advance the list that holds the minimum. Keep the minimum in a heap and the maximum in a variable."
    - "heap = [(lst[0], i, 0)]; hi = max(firsts); best = [heap min, hi]; loop: v, i, j = pop(); if hi - v < best width: best = [v, hi]; if j + 1 == len(lists[i]): break; nxt = lists[i][j + 1]; hi = max(hi, nxt); push((nxt, i, j + 1))"
  complexity: { time: "O(N log k) for N values in k lists", space: "O(k)" }
---
Each sensor reports its values in a sorted list. Return the narrowest range [lo, hi] that contains at least one value from every sensor. If several ranges are equally narrow, return the one with the smaller lo. Every list is non-empty.

```
readings = [[4, 10, 15, 24, 26], [0, 9, 12, 20], [5, 18, 22, 30]]
->  [20, 24]

readings = [[1, 2, 3], [1, 2, 3], [1, 2, 3]]
->  [1, 1]
```
