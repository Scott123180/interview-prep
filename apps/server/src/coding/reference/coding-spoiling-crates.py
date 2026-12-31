from collections import deque

def minutesToSpoil(warehouse):
    rows, cols = len(warehouse), len(warehouse[0])
    g = [row[:] for row in warehouse]
    queue = deque((r, c) for r in range(rows) for c in range(cols) if g[r][c] == 2)
    fresh = sum(row.count(1) for row in g)
    minutes = 0
    while queue and fresh:
        for _ in range(len(queue)):
            r, c = queue.popleft()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < rows and 0 <= nc < cols and g[nr][nc] == 1:
                    g[nr][nc] = 2
                    fresh -= 1
                    queue.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1
