from collections import Counter

def traceWord(grid, word):
    rows, cols = len(grid), len(grid[0])
    have = Counter("".join(grid))
    if any(have[c] < k for c, k in Counter(word).items()):
        return False
    used = [[False] * cols for _ in range(rows)]

    def dfs(r, c, i):
        if used[r][c] or grid[r][c] != word[i]:
            return False
        if i == len(word) - 1:
            return True
        used[r][c] = True
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and dfs(nr, nc, i + 1):
                used[r][c] = False
                return True
        used[r][c] = False
        return False

    return any(dfs(r, c, 0) for r in range(rows) for c in range(cols))
