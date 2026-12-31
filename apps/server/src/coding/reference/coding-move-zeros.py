def moveZeros(slots):
    w = 0
    for x in slots:
        if x:
            slots[w] = x
            w += 1
    for i in range(w, len(slots)):
        slots[i] = 0
    return slots
