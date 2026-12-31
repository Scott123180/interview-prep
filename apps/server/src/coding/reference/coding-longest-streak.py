def longestStreak(days):
    have = set(days)
    best = 0
    for d in have:
        if d - 1 not in have:
            n = 1
            while d + n in have:
                n += 1
            best = max(best, n)
    return best
