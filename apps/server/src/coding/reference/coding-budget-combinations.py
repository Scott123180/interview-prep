def budgetCombos(prices, budget):
    prices = sorted(prices)
    out, cur = [], []

    def go(start, left):
        if left == 0:
            out.append(cur[:])
            return
        for i in range(start, len(prices)):
            if prices[i] > left:
                break
            cur.append(prices[i])
            go(i, left - prices[i])
            cur.pop()

    go(0, budget)
    return out
