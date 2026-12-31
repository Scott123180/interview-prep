def twoPayments(payments, refund):
    seen = {}
    for j, x in enumerate(payments):
        if refund - x in seen:
            return [seen[refund - x], j]
        seen.setdefault(x, j)
    return []
