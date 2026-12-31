def runningOrders(jobs):
    out, cur = [], []
    used = [False] * len(jobs)

    def go():
        if len(cur) == len(jobs):
            out.append(cur[:])
            return
        for i, job in enumerate(jobs):
            if not used[i]:
                used[i] = True
                cur.append(job)
                go()
                cur.pop()
                used[i] = False

    go()
    return out
