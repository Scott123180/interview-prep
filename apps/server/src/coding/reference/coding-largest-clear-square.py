def largestSquare(site):
    best = 0
    prev = [0] * (len(site[0]) + 1)
    for row in site:
        cur = [0]
        for c, ch in enumerate(row):
            cur.append(1 + min(prev[c], prev[c + 1], cur[c]) if ch == "1" else 0)
            best = max(best, cur[-1])
        prev = cur
    return best * best
