def bracketStrings(n):
    out = []

    def go(s, opens, closes):
        if len(s) == 2 * n:
            out.append(s)
            return
        if opens < n:
            go(s + "(", opens + 1, closes)
        if closes < opens:
            go(s + ")", opens, closes + 1)

    go("", 0, 0)
    return out
