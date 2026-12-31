def canFinish(courses, prerequisites):
    graph = [[] for _ in range(courses)]
    indeg = [0] * courses
    for a, b in prerequisites:
        graph[b].append(a)
        indeg[a] += 1
    ready = [c for c in range(courses) if indeg[c] == 0]
    taken = 0
    while ready:
        c = ready.pop()
        taken += 1
        for after in graph[c]:
            indeg[after] -= 1
            if indeg[after] == 0:
                ready.append(after)
    return taken == courses
