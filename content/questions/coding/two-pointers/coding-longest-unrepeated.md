---
id: coding-longest-unrepeated
title: Longest stretch without a repeated character
category: coding
subcategory: two-pointers
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [sliding-window, hashing, strings]
why_asked: "The classic variable-size sliding window: grow on the right, shrink on the left, and keep a map that makes shrinking O(1)."
signals:
  - Keeps a window with no repeats and a map of each character’s last index
  - Jumps the left edge past the previous occurrence instead of stepping
  - Never moves the left edge backwards
  - O(n) time, O(alphabet) space
pitfalls:
  - Checks every substring, O(n²) or worse
  - Moves the left edge back to an older position when a character repeats outside the window
follow_ups:
  - Allow at most k distinct characters instead.
  - Return the stretch itself.
references:
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
  - title: Tech Interview Handbook
    author: Yangshun Tay
    publisher: GitHub
    url: https://github.com/yangshun/tech-interview-handbook
    accessed: 2026-12-31
coding:
  signature: "longestUnrepeated(s: string) -> int"
  todo: "Return the length of the longest substring with no repeated character."
  examples:
    - { args: ["abcabcbb"], expected: 3 }
    - { args: ["bbbbb"], expected: 1 }
    - { args: ["pwwkew"], expected: 3 }
  hidden:
    - { name: "empty", args: [""], expected: 0 }
    - { name: "one character", args: ["z"], expected: 1 }
    - { name: "all different", args: ["abcdef"], expected: 6 }
    - { name: "repeat far back", args: ["abba"], expected: 2 }
    - { name: "spaces count", args: ["a b c a"], expected: 3 }
    - { args: ["dvdf"], expected: 3 }
    - { args: ["tmmzuxt"], expected: 5 }
    - { name: "long input", args: ["gmgjnjcpknmpjfoodgchnnflkgklhcfccmaodohaaibeoaipgmpjkjjjdbomkpcondllfdmogaebphfomoacjpidghmlmckfbhcmcgaaaaccjpjflndhhhkckpipidibgegpkdlehdbmmbhocpohmklngkfimbkiholjnojldhgooidpgcdiefniajngmafjjklnhpjbljgcjmjfhjdinecdmlnepddlelpgcpehdjeoalnipepiildefkfdaldbielepkklepgipknklggdbjplmmnbjilcilcjbenfkookaehfnemkiagahjaiiiglmglhkeflaocmoaimmjoiggcfijldpjmpindhkbmelbkajghjdkdfihaocdgkgiebjndomfpfbaaonnoajfeehlmebkgcdlplhmicjlfmgpffpmpbghdfimjdgpbpbcfcpalffocdiagdegielobfbcfhlnfbdigcfikajemmcmkgldhneohf"], expected: 12 }
  constraints:
    - "0 ≤ len(s) ≤ 5 · 10⁴"
    - "Printable ASCII characters"
  hints:
    - "Keep a window that never contains a repeat. When the next character is already inside it, what must happen to the window’s left edge?"
    - "Remember each character’s last index. When s[r] was last seen at or after the left edge, move the left edge just past that index."
    - "last = {}; left = best = 0; for r, c in enumerate(s): if last.get(c, -1) >= left: left = last[c] + 1; last[c] = r; best = max(best, r - left + 1); return best"
  complexity: { time: "O(n)", space: "O(k) for k distinct characters" }
---
A session token generator wants to know the longest stretch of a string in which no character repeats. Return its length.

```
s = "abcabcbb"
->  3

s = "bbbbb"
->  1
```
