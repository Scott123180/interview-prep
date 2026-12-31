def repaint(picture, row, col, color):
    old = picture[row][col]
    if old == color:
        return picture
    rows, cols = len(picture), len(picture[0])
    stack = [(row, col)]
    while stack:
        r, c = stack.pop()
        if 0 <= r < rows and 0 <= c < cols and picture[r][c] == old:
            picture[r][c] = color
            stack += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]
    return picture
