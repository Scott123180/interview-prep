def fewestCalls(sizes, n):
    inf = float("inf")
    best = [0] + [inf] * n
    for t in range(1, n + 1):
        for s in sizes:
            if s <= t and best[t - s] + 1 < best[t]:
                best[t] = best[t - s] + 1
    return best[n] if best[n] < inf else -1
