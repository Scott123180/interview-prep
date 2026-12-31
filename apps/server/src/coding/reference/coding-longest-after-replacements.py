def longestAfterFixes(s, k):
    count = [0] * 26
    left = top = best = 0
    for r, c in enumerate(s):
        count[ord(c) - 65] += 1
        top = max(top, count[ord(c) - 65])
        while (r - left + 1) - top > k:
            count[ord(s[left]) - 65] -= 1
            left += 1
        best = max(best, r - left + 1)
    return best
