def tokenBucket(capacity, refill, times):
    out = []
    tokens = capacity
    last = times[0] if times else 0
    for t in times:
        tokens = min(capacity, tokens + (t - last) * refill)
        last = t
        if tokens > 0:
            tokens -= 1
            out.append(True)
        else:
            out.append(False)
    return out
