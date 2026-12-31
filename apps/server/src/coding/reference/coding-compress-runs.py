def compress(s):
    pieces, i = [], 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        pieces += [s[i], str(j - i)]
        i = j
    out = "".join(pieces)
    return out if len(out) < len(s) else s
