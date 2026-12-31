def editSteps(source, goal):
    prev = list(range(len(goal) + 1))
    for i, ch in enumerate(source, 1):
        cur = [i]
        for j, d in enumerate(goal, 1):
            cur.append(prev[j - 1] if ch == d else 1 + min(prev[j], cur[j - 1], prev[j - 1]))
        prev = cur
    return prev[-1]
