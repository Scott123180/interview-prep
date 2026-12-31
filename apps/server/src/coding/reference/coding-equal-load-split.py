def equalSplit(loads):
    total = sum(loads)
    if total % 2:
        return False
    half = total // 2
    can = [True] + [False] * half
    for x in loads:
        for s in range(half, x - 1, -1):
            if can[s - x]:
                can[s] = True
    return can[half]
