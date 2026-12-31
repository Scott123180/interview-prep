def bestRun(gains):
    here = best = gains[0]
    for g in gains[1:]:
        here = max(g, here + g)
        best = max(best, here)
    return best
