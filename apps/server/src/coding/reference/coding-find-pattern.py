def findPattern(text, pattern):
    n, m = len(text), len(pattern)
    if m > n:
        return []
    base, mod = 257, (1 << 61) - 1
    high = pow(base, m - 1, mod)
    target = window = 0
    for i in range(m):
        target = (target * base + ord(pattern[i])) % mod
        window = (window * base + ord(text[i])) % mod
    out = []
    for i in range(n - m + 1):
        if window == target and text[i:i + m] == pattern:
            out.append(i)
        if i + m < n:
            window = ((window - ord(text[i]) * high) * base + ord(text[i + m])) % mod
    return out
