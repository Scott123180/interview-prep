# Contract: coding problem file with node types

```yaml
coding:
  signature: "reverseList(head: ListNode) -> ListNode"
  todo: "Return the head of the reversed list."
  examples:
    - { args: [[4, 8, 15]], expected: [15, 8, 4] }
  hidden:
    - { name: "empty list", args: [[]], expected: [] }
```

```yaml
coding:
  signature: "maxDepth(root: TreeNode) -> int"
  examples:
    - { args: [[3, 1, 7, null, 2]], expected: 3 }
```

Errors at load (named file and field):

- `ListNode[][]`, `map<string, TreeNode>`: "ListNode and TreeNode may be used alone or in a list (ListNode[])."
- tree array `[null, 1]`: "a tree's first value is its root and cannot be null".
- list array `[1, null]`: "[1]: expected int, got null".

Starter (Python) for `reverseList`:

```python
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next

def reverseList(head: ListNode | None) -> ListNode | None:
    # Return the head of the reversed list.
    return None
```

Run results show lists and trees as arrays: `expected [15, 8, 4]`, `actual [4, 8, 15]`.

`npm run coding:verify [--only <id,…>] [--languages <l,…>]`: prints one line per problem
(`PASS`/`FAIL id: reference ok · starters 7/7`) and a summary; exits 1 on any failure or when the
container tool or an image is missing.
