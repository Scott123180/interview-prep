def fewestBoats(weights, limit):
    w = sorted(weights)
    i, j = 0, len(w) - 1
    boats = 0
    while i <= j:
        if w[i] + w[j] <= limit:
            i += 1
        j -= 1
        boats += 1
    return boats
