from collections import deque

def runHitCounter(ops, times):
    q = deque()
    out = []
    for op, t in zip(ops, times):
        if op == "hit":
            q.append(t)
        else:
            while q and q[0] <= t - 300:
                q.popleft()
            out.append(len(q))
    return out
