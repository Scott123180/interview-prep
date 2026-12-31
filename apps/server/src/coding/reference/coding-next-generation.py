def nextGeneration(grid):
    rows, cols = len(grid), len(grid[0])
    out = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            live = 0
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    if (dr or dc) and 0 <= r + dr < rows and 0 <= c + dc < cols:
                        live += grid[r + dr][c + dc]
            out[r][c] = 1 if live == 3 or (grid[r][c] and live == 2) else 0
    return out
