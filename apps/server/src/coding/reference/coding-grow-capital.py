import heapq

def growCapital(k, capital, profits, needs):
    order = sorted(zip(needs, profits))
    heap = []
    i = 0
    for _ in range(k):
        while i < len(order) and order[i][0] <= capital:
            heapq.heappush(heap, -order[i][1])
            i += 1
        if not heap:
            break
        capital -= heapq.heappop(heap)
    return capital
