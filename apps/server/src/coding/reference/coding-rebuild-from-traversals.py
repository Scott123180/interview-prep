import sys

def rebuildTree(preorder, inorder):
    sys.setrecursionlimit(10000)
    index = {v: i for i, v in enumerate(inorder)}
    it = iter(preorder)

    def build(lo, hi):
        if lo > hi:
            return None
        v = next(it)
        node = TreeNode(v)
        m = index[v]
        node.left = build(lo, m - 1)
        node.right = build(m + 1, hi)
        return node

    return build(0, len(inorder) - 1)
