def wordsInGrid(grid, words):
    trie = {}
    for w in words:
        node = trie
        for c in w:
            node = node.setdefault(c, {})
        node["$"] = w
    rows, cols = len(grid), len(grid[0])
    used = [[False] * cols for _ in range(rows)]
    found = set()

    def dfs(r, c, node):
        ch = grid[r][c]
        if used[r][c] or ch not in node:
            return
        node = node[ch]
        if "$" in node:
            found.add(node["$"])
        used[r][c] = True
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols:
                dfs(nr, nc, node)
        used[r][c] = False

    for r in range(rows):
        for c in range(cols):
            dfs(r, c, trie)
    return sorted(found)
