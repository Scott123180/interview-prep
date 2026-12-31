def twoUnpaired(ids):
    x = 0
    for v in ids:
        x ^= v
    bit = x & -x
    a = 0
    for v in ids:
        if v & bit:
            a ^= v
    return sorted([a, x ^ a])
