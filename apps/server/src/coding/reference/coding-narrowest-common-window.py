import heapq

def narrowestRange(readings):
    heap = [(lst[0], i, 0) for i, lst in enumerate(readings)]
    heapq.heapify(heap)
    hi = max(lst[0] for lst in readings)
    best = [heap[0][0], hi]
    while True:
        v, i, j = heapq.heappop(heap)
        if hi - v < best[1] - best[0]:
            best = [v, hi]
        if j + 1 == len(readings[i]):
            return best
        nxt = readings[i][j + 1]
        hi = max(hi, nxt)
        heapq.heappush(heap, (nxt, i, j + 1))
