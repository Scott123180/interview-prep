def firstFailing(failed):
    lo, hi = 0, len(failed)
    while lo < hi:
        mid = (lo + hi) // 2
        if failed[mid]:
            hi = mid
        else:
            lo = mid + 1
    return lo if lo < len(failed) else -1
