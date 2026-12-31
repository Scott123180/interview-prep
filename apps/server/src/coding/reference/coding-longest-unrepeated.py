def longestUnrepeated(s):
    last = {}
    left = best = 0
    for r, c in enumerate(s):
        if last.get(c, -1) >= left:
            left = last[c] + 1
        last[c] = r
        best = max(best, r - left + 1)
    return best
