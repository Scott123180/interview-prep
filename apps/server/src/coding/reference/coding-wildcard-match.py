def wildcardMatch(name, pattern):
    m = len(pattern)
    prev = [True] + [False] * m
    for j in range(1, m + 1):
        prev[j] = prev[j - 1] and pattern[j - 1] == "*"
    for ch in name:
        cur = [False] * (m + 1)
        for j in range(1, m + 1):
            p = pattern[j - 1]
            if p == "*":
                cur[j] = cur[j - 1] or prev[j]
            else:
                cur[j] = prev[j - 1] and (p == ch or p == "?")
        prev = cur
    return prev[m]
