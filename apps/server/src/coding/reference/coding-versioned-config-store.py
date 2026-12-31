from bisect import bisect_right

def runConfigStore(ops, keys, values, times):
    store = {}
    out = []
    for op, k, v, t in zip(ops, keys, values, times):
        if op == "set":
            ts, vs = store.setdefault(k, ([], []))
            ts.append(t)
            vs.append(v)
        else:
            ts, vs = store.get(k, ([], []))
            i = bisect_right(ts, t) - 1
            out.append(vs[i] if i >= 0 else "")
    return out
