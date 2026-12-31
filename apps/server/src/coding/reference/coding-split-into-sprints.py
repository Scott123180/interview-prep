def lightestHeaviest(tasks, k):
    def sprints(limit):
        count, load = 1, 0
        for t in tasks:
            if load + t > limit:
                count += 1
                load = 0
            load += t
        return count

    lo, hi = max(tasks), sum(tasks)
    while lo < hi:
        mid = (lo + hi) // 2
        if sprints(mid) <= k:
            hi = mid
        else:
            lo = mid + 1
    return lo
