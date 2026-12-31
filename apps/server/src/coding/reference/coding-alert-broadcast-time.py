import heapq

def broadcastTime(delays, servers, source):
    graph = {}
    for u, v, t in delays:
        graph.setdefault(u, []).append((v, t))
    dist = {}
    heap = [(0, source)]
    while heap:
        t, u = heapq.heappop(heap)
        if u in dist:
            continue
        dist[u] = t
        for v, w in graph.get(u, []):
            if v not in dist:
                heapq.heappush(heap, (t + w, v))
    return max(dist.values()) if len(dist) == servers else -1
