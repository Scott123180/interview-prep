import heapq

def buildOrder(packages, deps):
    needs = {p: [] for p in packages}
    indegree = {p: 0 for p in packages}
    for a, b in deps:
        needs[a].append(b)
        indegree[b] += 1
    ready = [p for p in packages if indegree[p] == 0]
    heapq.heapify(ready)
    out = []
    while ready:
        p = heapq.heappop(ready)
        out.append(p)
        for q in needs[p]:
            indegree[q] -= 1
            if indegree[q] == 0:
                heapq.heappush(ready, q)
    return out if len(out) == len(packages) else []
