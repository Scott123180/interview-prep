from collections import deque

def windowPeaks(load, k):
    dq = deque()
    out = []
    for i, x in enumerate(load):
        while dq and load[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(load[dq[0]])
    return out
