def loopStart(charge, cost):
    if sum(charge) < sum(cost):
        return -1
    start = tank = 0
    for i in range(len(charge)):
        tank += charge[i] - cost[i]
        if tank < 0:
            start = i + 1
            tank = 0
    return start
