def fewestHops(jumps):
    hops = end = far = 0
    for i in range(len(jumps) - 1):
        far = max(far, i + jumps[i])
        if i == end:
            hops += 1
            end = far
    return hops
