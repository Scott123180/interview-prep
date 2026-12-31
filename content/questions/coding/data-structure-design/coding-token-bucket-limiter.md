---
id: coding-token-bucket-limiter
title: A token-bucket rate limiter
category: coding
subcategory: data-structure-design
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [design, rate-limiting, simulation]
why_asked: Rate limiting is a favorite system-design follow-up; coding the token bucket checks refill arithmetic and the capacity cap.
signals:
  - Refills tokens based on elapsed time, capped at capacity
  - Allows a request when a token is available and spends it
  - Uses integer arithmetic without drift
  - Discusses where the limiter would live in a real system
pitfalls:
  - Refills without the cap
  - Refills once per request instead of by elapsed time
  - Starts the bucket empty when the statement says full
follow_ups:
  - Requests have different costs.
  - Limit per user across many servers.
references:
  - title: Token bucket
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Token_bucket
    accessed: 2026-12-31
  - title: "Engineering Manager Interview Guide: Process, Questions, and Top Tips"
    publisher: Aced (formerly Exponent)
    url: https://www.aced.io/blog/how-to-prepare-for-an-engineering-manager-interview
    accessed: 2026-12-31
coding:
  signature: "tokenBucket(capacity: int, refill: int, times: int[]) -> bool[]"
  todo: "Return, for each request time, whether it is allowed."
  examples:
    - { args: [2, 1, [0, 0, 0, 1, 1, 3]], expected: [true, true, false, true, false, true] }
    - { args: [1, 5, [10, 10, 11]], expected: [true, false, true] }
  hidden:
    - { name: "no requests", args: [3, 1, []], expected: [] }
    - { name: "no refill", args: [2, 0, [0, 5, 10]], expected: [true, true, false] }
    - { name: "cap holds", args: [2, 10, [0, 100, 100, 100]], expected: [true, true, true, false] }
    - { name: "steady rate", args: [1, 1, [0, 1, 2, 3]], expected: [true, true, true, true] }
    - { name: "burst then wait", args: [3, 1, [0, 0, 0, 0, 2, 2, 2]], expected: [true, true, true, false, true, true, false] }
    - { name: "long run", args: [5, 2, [0, 7, 16, 18, 18, 24, 39, 41, 43, 44, 49, 54, 56, 56, 56, 58, 58, 61, 80, 80, 83, 84, 86, 91, 94, 96, 97, 101, 106, 107, 111, 113, 114, 115, 115, 117, 122, 129, 130, 131, 131, 135, 135, 136, 140, 142, 145, 150, 150, 152, 158, 160, 163, 166, 170, 184, 195, 196, 202, 206, 206, 207, 216, 216, 217, 218, 224, 228, 229, 230, 232, 232, 232, 234, 235, 235, 242, 244, 244, 248, 250, 251, 254, 261, 265, 269, 277, 287, 295, 297, 301, 302, 308, 310, 311, 311, 319, 321, 321, 322, 323, 324, 325, 328, 331, 336, 338, 338, 346, 353, 353, 353, 353, 354, 356, 359, 360, 363, 366, 367, 368, 376, 377, 379, 387, 397, 401, 401, 405, 413, 421, 423, 426, 433, 437, 441, 457, 460, 464, 464, 466, 470, 471, 482, 489, 496, 497, 503, 511, 524, 525, 529, 533, 536, 540, 542, 546, 547, 548, 560, 561, 563, 563, 566, 570, 571, 572, 572, 582, 582, 593, 593, 596, 600, 606, 609, 612, 615, 618, 619, 621, 621, 622, 631, 632, 635, 640, 644, 646, 658, 660, 661, 661, 662, 664, 667, 667, 673, 683, 685, 686, 688, 689, 695, 696, 699, 703, 710, 725, 726, 730, 733, 737, 738, 744, 766, 769, 770, 774, 774, 780, 783, 783, 787, 787, 787, 788, 790, 796, 797, 800, 801, 806, 821, 829, 834, 835, 837, 840, 841, 845, 847, 859, 860, 862, 864, 869, 873, 874, 878, 878, 882, 883, 886, 891, 891, 891, 893, 895, 895, 895, 897, 898, 899, 900, 911, 915, 916, 918, 921, 932, 936, 940, 941, 942, 942, 945, 946, 947, 951, 953, 955, 960, 961, 962, 966, 967, 972, 973, 974, 978, 978, 982, 984, 986, 986, 991, 993, 997, 1000]], expected: [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true] }
  constraints:
    - "1 ≤ capacity ≤ 10⁶"
    - "0 ≤ refill ≤ 10⁶"
    - "0 ≤ len(times) ≤ 10⁵"
    - "0 ≤ times[i] ≤ 10⁹"
  hints:
    - "You do not need a timer. What can you compute when a request arrives?"
    - "On each request, add refill × (seconds since the last request) tokens, cap at capacity, then spend one if available."
    - "tokens = capacity; last = times[0] if times else 0; for t in times: tokens = min(capacity, tokens + (t - last) * refill); last = t; if tokens > 0: tokens -= 1; out.append(True) else: out.append(False)"
  complexity: { time: "O(n)", space: "O(1) besides the output" }
---
A bucket starts full with capacity tokens and gains refill tokens every whole second (never more than capacity). Requests arrive at the given whole-second times, in non-decreasing order, and each needs one token. Return, for each request, whether it was allowed. The first request’s time is when the bucket starts.

```
capacity = 2
refill   = 1
times    = [0, 0, 0, 1, 1, 3]
->  [true, true, false, true, false, true]

capacity = 1
refill   = 5
times    = [10, 10, 11]
->  [true, false, true]
```
