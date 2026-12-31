from collections import OrderedDict

def runLru(capacity, ops, args):
    cache = OrderedDict()
    out = []
    for op, a in zip(ops, args):
        if op == "get":
            if a[0] in cache:
                cache.move_to_end(a[0])
                out.append(cache[a[0]])
            else:
                out.append(-1)
        else:
            cache[a[0]] = a[1]
            cache.move_to_end(a[0])
            if len(cache) > capacity:
                cache.popitem(last=False)
    return out
