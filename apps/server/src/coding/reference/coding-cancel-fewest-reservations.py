def fewestCancellations(reservations):
    kept = 0
    last = float("-inf")
    for s, e in sorted(reservations, key=lambda r: r[1]):
        if s >= last:
            kept += 1
            last = e
    return len(reservations) - kept
