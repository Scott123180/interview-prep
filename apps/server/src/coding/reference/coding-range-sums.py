def rangeSums(sales, queries):
    prefix = [0]
    for s in sales:
        prefix.append(prefix[-1] + s)
    return [prefix[j + 1] - prefix[i] for i, j in queries]
