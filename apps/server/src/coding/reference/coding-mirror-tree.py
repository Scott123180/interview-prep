def mirrorTree(root):
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        node.left, node.right = node.right, node.left
        stack.extend(c for c in (node.left, node.right) if c)
    return root
