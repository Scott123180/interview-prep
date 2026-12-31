def bestShifts(pay):
    prev, cur = 0, 0
    for p in pay:
        prev, cur = cur, max(cur, prev + p)
    return cur
