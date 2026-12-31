---
id: coding-largest-banner
title: Largest rectangle under a bar chart
category: coding
subcategory: stacks-queues
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [monotonic-stack, arrays]
why_asked: "A hard monotonic-stack problem: for each bar you need the nearest shorter bar on both sides, found in one pass."
signals:
  - Keeps a stack of increasing heights and computes areas when a shorter bar arrives
  - Uses the new top of the stack as the left limit after popping
  - Flushes the stack at the end (or appends a 0 sentinel)
  - O(n) time and explains the amortized argument
pitfalls:
  - Expands from every bar to both sides, O(n²)
  - Computes the width with the wrong left boundary
  - Forgets the bars left on the stack at the end
follow_ups:
  - Find the largest rectangle of 1s in a 0/1 grid.
  - Use divide and conquer instead. What is its worst case?
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "largestBanner(heights: int[]) -> int"
  todo: "Return the area of the largest rectangle that fits under the bars."
  examples:
    - { args: [[2, 1, 5, 6, 2, 3]], expected: 10 }
    - { args: [[2, 4]], expected: 4 }
  hidden:
    - { name: "one bar", args: [[7]], expected: 7 }
    - { name: "equal bars", args: [[3, 3, 3]], expected: 9 }
    - { name: "rising", args: [[1, 2, 3, 4, 5]], expected: 9 }
    - { name: "falling", args: [[5, 4, 3, 2, 1]], expected: 9 }
    - { name: "zero bar in the middle", args: [[4, 0, 4]], expected: 4 }
    - { args: [[6, 2, 5, 4, 5, 1, 6]], expected: 12 }
    - { name: "long chart", args: [[824, 944, 713, 465, 112, 52, 109, 17, 887, 643, 231, 80, 662, 596, 72, 437, 88, 957, 916, 668, 414, 252, 884, 131, 725, 29, 554, 576, 914, 927, 305, 559, 228, 709, 854, 205, 808, 140, 971, 646, 586, 721, 756, 440, 618, 102, 679, 613, 53, 567, 328, 753, 839, 426, 76, 29, 802, 380, 375, 675, 449, 296, 609, 60, 118, 896, 629, 546, 78, 82, 552, 135, 899, 984, 351, 872, 613, 210, 950, 456, 890, 865, 157, 767, 819, 407, 801, 804, 137, 174, 236, 806, 912, 969, 728, 704, 951, 706, 903, 750, 27, 772, 942, 445, 34, 328, 319, 87, 511, 321, 712, 373, 757, 132, 871, 708, 432, 506, 997, 305, 197, 58, 336, 993, 918, 877, 613, 141, 33, 510, 3, 842, 165, 954, 369, 335, 381, 149, 764, 282, 302, 543, 757, 465, 932, 898, 129, 203, 112, 531, 815, 195, 143, 160, 588, 944, 881, 753, 306, 570, 626, 18, 984, 960, 288, 602, 797, 874, 569, 974, 29, 294, 500, 975, 592, 304, 484, 660, 686, 883, 758, 829, 344, 375, 614, 884, 152, 696, 922, 49, 676, 542, 200, 165, 19, 973, 94, 219, 32, 58, 692, 896, 532, 547, 205, 688, 233, 510, 886, 846, 71, 977, 872, 184, 85, 469, 0, 542, 501, 898, 868, 795, 94, 597, 373, 810, 85, 212, 611, 954, 708, 42, 892, 970, 863, 532, 709, 239, 473, 817, 631, 676, 557, 366, 220, 443, 667, 142, 530, 164, 552, 922, 950, 213, 108, 765, 855, 181, 905, 795, 686, 862, 187, 941, 441, 845, 382, 289, 301, 123, 421, 102, 96, 434, 481, 94, 345, 528, 936, 512, 672, 753, 643, 754, 969, 718, 343, 179, 806, 438, 84, 46, 631, 920, 635, 603, 342, 619, 76, 888, 825, 14, 430, 738, 351, 325, 807, 396, 40, 47, 306, 955, 215, 404, 444, 620, 747, 973, 959, 946, 102, 523, 744, 606, 774, 862, 968, 307, 156, 400, 419, 911, 61, 404, 535, 350, 425, 246, 730, 284, 131, 571, 791, 376, 779, 421, 569, 715, 335, 971, 862, 110, 1, 701, 1, 251, 20, 987, 507, 163, 918, 857, 309, 231, 640, 633, 46, 127, 436, 256, 201, 758, 302, 324, 834, 357, 20, 145, 661, 244, 86, 561, 308, 499, 639, 582, 159, 701, 83, 411, 719, 473, 247, 696, 139, 375, 684, 295, 823, 455, 385, 793, 953, 740, 347, 538, 380, 832, 374, 211, 219, 75, 805, 578, 598, 420, 993, 720, 191, 261, 553, 781, 149, 729, 205, 333, 503, 375, 947, 139, 857, 596, 10, 660, 478, 931, 937, 431, 123, 989, 234, 491, 853, 996, 899, 986, 664, 45, 154, 138, 500, 4, 193, 113, 655, 535, 389, 768, 978, 218, 291, 229, 96, 735, 994, 150, 356, 657, 143, 361, 58, 334, 75, 566, 430, 562, 710, 427, 573, 515, 901, 469, 893, 969, 948, 439, 563, 758, 458, 103, 882, 302, 496, 725, 200, 903, 282, 837, 527, 875]], expected: 6832 }
  constraints:
    - "1 ≤ len(heights) ≤ 10⁵"
    - "0 ≤ heights[i] ≤ 10⁴"
  hints:
    - "If a banner has the height of bar i, how far can it stretch to the left and to the right?"
    - "It stretches until the nearest shorter bar on each side. A stack of indexes with increasing heights finds both in one pass."
    - "stack = []; best = 0; for i, h in enumerate(heights + [0]): while stack and heights[stack[-1]] >= h: top = stack.pop(); left = stack[-1] if stack else -1; best = max(best, heights[top] * (i - left - 1)); stack.append(i); return best"
  complexity: { time: "O(n)", space: "O(n)" }
---
A bar chart has bars of width 1 with the given heights, side by side. A banner is a rectangle drawn inside the bars (it may span several bars, but not above the shortest one it covers). Return the largest banner area.

```
heights = [2, 1, 5, 6, 2, 3]
->  10

heights = [2, 4]
->  4
```
