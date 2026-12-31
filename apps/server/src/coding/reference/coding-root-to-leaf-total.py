def hasPathTotal(root, target):
    stack = [(root, target)] if root else []
    while stack:
        node, left = stack.pop()
        left -= node.val
        if not node.left and not node.right and left == 0:
            return True
        stack += [(c, left) for c in (node.left, node.right) if c]
    return False
