from collections import OrderedDict, defaultdict

def runLfu(capacity, ops, args):
    vals, count = {}, {}
    groups = defaultdict(OrderedDict)
    low = 0
    out = []

    def touch(k):
        nonlocal low
        c = count[k]
        del groups[c][k]
        if not groups[c]:
            del groups[c]
            if low == c:
                low = c + 1
        count[k] = c + 1
        groups[c + 1][k] = None

    for op, a in zip(ops, args):
        k = a[0]
        if op == "get":
            if k in vals:
                touch(k)
                out.append(vals[k])
            else:
                out.append(-1)
            continue
        if k in vals:
            vals[k] = a[1]
            touch(k)
            continue
        if len(vals) >= capacity:
            old, _ = groups[low].popitem(last=False)
            if not groups[low]:
                del groups[low]
            del vals[old]
            del count[old]
        vals[k] = a[1]
        count[k] = 1
        groups[1][k] = None
        low = 1
    return out
