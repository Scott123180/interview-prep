def unpairedId(ids):
    acc = 0
    for v in ids:
        acc ^= v
    return acc
