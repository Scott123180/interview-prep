def integerSqrt(n):
    lo, hi = 0, min(n, 3 * 10**8)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if mid * mid <= n:
            lo = mid
        else:
            hi = mid - 1
    return lo
