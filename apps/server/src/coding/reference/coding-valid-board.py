def validBoard(rows):
    seen = set()
    for r in range(9):
        for c in range(9):
            d = rows[r][c]
            if d == ".":
                continue
            keys = [("r", r, d), ("c", c, d), ("b", r // 3 * 3 + c // 3, d)]
            if any(k in seen for k in keys):
                return False
            seen.update(keys)
    return True
