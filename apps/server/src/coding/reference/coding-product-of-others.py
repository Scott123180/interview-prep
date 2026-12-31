def productOfOthers(factors):
    n = len(factors)
    out = [1] * n
    left = 1
    for i in range(n):
        out[i] = left
        left *= factors[i]
    right = 1
    for i in reversed(range(n)):
        out[i] *= right
        right *= factors[i]
    return out
