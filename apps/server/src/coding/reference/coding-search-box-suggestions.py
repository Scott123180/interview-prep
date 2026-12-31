from bisect import bisect_left

def suggestions(products, typed):
    products = sorted(products)
    out = []
    for i in range(1, len(typed) + 1):
        p = typed[:i]
        j = bisect_left(products, p)
        out.append([w for w in products[j:j + 3] if w.startswith(p)])
    return out
