def valueSpan(sorted_values, target):
    a = sorted_values

    def lower(t):
        lo, hi = 0, len(a)
        while lo < hi:
            mid = (lo + hi) // 2
            if a[mid] < t:
                lo = mid + 1
            else:
                hi = mid
        return lo

    i = lower(target)
    if i == len(a) or a[i] != target:
        return [-1, -1]
    return [i, lower(target + 1) - 1]
