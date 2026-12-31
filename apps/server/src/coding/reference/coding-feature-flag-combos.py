def flagCombos(flags):
    out = []
    cur = []

    def go(i):
        if i == len(flags):
            out.append(cur[:])
            return
        go(i + 1)
        cur.append(flags[i])
        go(i + 1)
        cur.pop()

    go(0)
    return out
