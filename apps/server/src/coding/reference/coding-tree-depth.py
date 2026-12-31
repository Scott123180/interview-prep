def treeDepth(root):
    depth = 0
    level = [root] if root else []
    while level:
        depth += 1
        level = [c for n in level for c in (n.left, n.right) if c]
    return depth
