def splitsIntoWords(text, words):
    known = set(words)
    longest = max((len(w) for w in known), default=0)
    ok = [True] + [False] * len(text)
    for i in range(1, len(text) + 1):
        for j in range(max(0, i - longest), i):
            if ok[j] and text[j:i] in known:
                ok[i] = True
                break
    return ok[-1]
