def commonPrefix(paths):
    if not paths:
        return ""
    for i, c in enumerate(paths[0]):
        for p in paths[1:]:
            if i >= len(p) or p[i] != c:
                return paths[0][:i]
    return paths[0]
