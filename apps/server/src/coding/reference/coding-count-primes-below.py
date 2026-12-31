from math import isqrt

def primesBelow(n):
    if n < 3:
        return 0
    is_p = bytearray([1]) * n
    is_p[0] = is_p[1] = 0
    for p in range(2, isqrt(n - 1) + 1):
        if is_p[p]:
            is_p[p * p::p] = bytearray(len(range(p * p, n, p)))
    return sum(is_p)
