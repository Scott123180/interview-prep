import heapq

def nearestDepots(depots, k):
    heap = []
    for x, y in depots:
        heapq.heappush(heap, (-(x * x + y * y), -x, -y))
        if len(heap) > k:
            heapq.heappop(heap)
    best = sorted((-d, -nx, -ny) for d, nx, ny in heap)
    return [[x, y] for _, x, y in best]
