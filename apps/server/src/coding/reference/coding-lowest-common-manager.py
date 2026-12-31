def lowestCommonManager(reports, ceo, a, b):
    answer = None
    def walk(p):
        nonlocal answer
        found = (p == a) + (p == b) + sum(walk(r) for r in reports.get(p, []))
        if found == 2 and answer is None:
            answer = p
        return found
    walk(ceo)
    return answer
