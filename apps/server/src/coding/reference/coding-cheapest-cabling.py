def cheapestCabling(offices):
    n = len(offices)
    inf = float("inf")
    best = [inf] * n
    best[0] = 0
    used = [False] * n
    total = 0
    for _ in range(n):
        u = -1
        for i in range(n):
            if not used[i] and (u == -1 or best[i] < best[u]):
                u = i
        used[u] = True
        total += best[u]
        ux, uy = offices[u]
        for v in range(n):
            if not used[v]:
                d = abs(ux - offices[v][0]) + abs(uy - offices[v][1])
                if d < best[v]:
                    best[v] = d
    return total
