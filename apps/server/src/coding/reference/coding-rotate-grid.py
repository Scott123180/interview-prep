def rotateGrid(grid):
    n = len(grid)
    return [[grid[n - 1 - i][j] for i in range(n)] for j in range(n)]
