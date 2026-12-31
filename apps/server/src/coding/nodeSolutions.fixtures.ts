import type { Language } from '@interview-prep/shared';

/**
 * Reference solutions in all seven languages for the node-type problems (034, D-532): two list and
 * two tree problems from the bank, plus two test-only functions (a list of trees, and a list that
 * loops back on itself) that prove the rest of the node handling in every harness.
 */
export type Solutions = Record<Language, string>;

export const NODE_SOLUTIONS: Record<string, Solutions> = {
  'coding-reverse-list': {
    python: `def reverseList(head):
    prev = None
    while head:
        head.next, prev, head = prev, head, head.next
    return prev
`,
    typescript: `export function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  while (head) {
    const next: ListNode | null = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}
`,
    javascript: `export function reverseList(head) {
  let prev = null;
  while (head) {
    const next = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}
`,
    java: `class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null;
        while (head != null) {
            ListNode next = head.next;
            head.next = prev;
            prev = head;
            head = next;
        }
        return prev;
    }
}
`,
    cpp: `class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        while (head) {
            ListNode* next = head->next;
            head->next = prev;
            prev = head;
            head = next;
        }
        return prev;
    }
};
`,
    go: `func reverseList(head *ListNode) *ListNode {
	var prev *ListNode
	for head != nil {
		next := head.Next
		head.Next = prev
		prev, head = head, next
	}
	return prev
}
`,
    ruby: `def reverseList(head)
  prev = nil
  while head
    nxt = head.next
    head.next = prev
    prev = head
    head = nxt
  end
  prev
end
`,
  },
  'coding-merge-sorted-feeds': {
    python: `def mergeFeeds(feeds):
    values = []
    for head in feeds:
        while head:
            values.append(head.val)
            head = head.next
    out = None
    for v in sorted(values, reverse=True):
        out = ListNode(v, out)
    return out
`,
    typescript: `export function mergeFeeds(feeds: (ListNode | null)[]): ListNode | null {
  const values: number[] = [];
  for (let head of feeds) for (; head; head = head.next) values.push(head.val);
  let out: ListNode | null = null;
  for (const v of values.sort((a, b) => b - a)) out = new ListNode(v, out);
  return out;
}
`,
    javascript: `export function mergeFeeds(feeds) {
  const values = [];
  for (let head of feeds) for (; head; head = head.next) values.push(head.val);
  let out = null;
  for (const v of values.sort((a, b) => b - a)) out = new ListNode(v, out);
  return out;
}
`,
    java: `import java.util.*;

class Solution {
    public ListNode mergeFeeds(ListNode[] feeds) {
        PriorityQueue<ListNode> heap = new PriorityQueue<>((a, b) -> Integer.compare(a.val, b.val));
        for (ListNode head : feeds) if (head != null) heap.add(head);
        ListNode dummy = new ListNode(0), tail = dummy;
        while (!heap.isEmpty()) {
            ListNode node = heap.poll();
            tail.next = node;
            tail = node;
            if (node.next != null) heap.add(node.next);
        }
        tail.next = null;
        return dummy.next;
    }
}
`,
    cpp: `class Solution {
public:
    ListNode* mergeFeeds(vector<ListNode*>& feeds) {
        auto later = [](ListNode* a, ListNode* b) { return a->val > b->val; };
        priority_queue<ListNode*, vector<ListNode*>, decltype(later)> heap(later);
        for (ListNode* head : feeds) if (head) heap.push(head);
        ListNode dummy;
        ListNode* tail = &dummy;
        while (!heap.empty()) {
            ListNode* node = heap.top();
            heap.pop();
            tail->next = node;
            tail = node;
            if (node->next) heap.push(node->next);
        }
        tail->next = nullptr;
        return dummy.next;
    }
};
`,
    go: `import "sort"

func mergeFeeds(feeds []*ListNode) *ListNode {
	values := []int{}
	for _, head := range feeds {
		for ; head != nil; head = head.Next {
			values = append(values, head.Val)
		}
	}
	sort.Sort(sort.Reverse(sort.IntSlice(values)))
	var out *ListNode
	for _, v := range values {
		out = &ListNode{Val: v, Next: out}
	}
	return out
}
`,
    ruby: `def mergeFeeds(feeds)
  values = []
  feeds.each do |head|
    while head
      values << head.val
      head = head.next
    end
  end
  values.sort.reverse.reduce(nil) { |out, v| ListNode.new(v, out) }
end
`,
  },
  'coding-tree-depth': {
    python: `def treeDepth(root):
    return 0 if root is None else 1 + max(treeDepth(root.left), treeDepth(root.right))
`,
    typescript: `export function treeDepth(root: TreeNode | null): number {
  return root ? 1 + Math.max(treeDepth(root.left), treeDepth(root.right)) : 0;
}
`,
    javascript: `export function treeDepth(root) {
  return root ? 1 + Math.max(treeDepth(root.left), treeDepth(root.right)) : 0;
}
`,
    java: `class Solution {
    public int treeDepth(TreeNode root) {
        return root == null ? 0 : 1 + Math.max(treeDepth(root.left), treeDepth(root.right));
    }
}
`,
    cpp: `class Solution {
public:
    int treeDepth(TreeNode* root) {
        return root ? 1 + max(treeDepth(root->left), treeDepth(root->right)) : 0;
    }
};
`,
    go: `func treeDepth(root *TreeNode) int {
	if root == nil {
		return 0
	}
	return 1 + max(treeDepth(root.Left), treeDepth(root.Right))
}
`,
    ruby: `def treeDepth(root)
  root.nil? ? 0 : 1 + [treeDepth(root.left), treeDepth(root.right)].max
end
`,
  },
  'coding-mirror-tree': {
    python: `def mirrorTree(root):
    if root:
        root.left, root.right = mirrorTree(root.right), mirrorTree(root.left)
    return root
`,
    typescript: `export function mirrorTree(root: TreeNode | null): TreeNode | null {
  if (root) [root.left, root.right] = [mirrorTree(root.right), mirrorTree(root.left)];
  return root;
}
`,
    javascript: `export function mirrorTree(root) {
  if (root) [root.left, root.right] = [mirrorTree(root.right), mirrorTree(root.left)];
  return root;
}
`,
    java: `class Solution {
    public TreeNode mirrorTree(TreeNode root) {
        if (root == null) return null;
        TreeNode left = mirrorTree(root.right);
        root.right = mirrorTree(root.left);
        root.left = left;
        return root;
    }
}
`,
    cpp: `class Solution {
public:
    TreeNode* mirrorTree(TreeNode* root) {
        if (!root) return nullptr;
        TreeNode* left = mirrorTree(root->right);
        root->right = mirrorTree(root->left);
        root->left = left;
        return root;
    }
};
`,
    go: `func mirrorTree(root *TreeNode) *TreeNode {
	if root != nil {
		root.Left, root.Right = mirrorTree(root.Right), mirrorTree(root.Left)
	}
	return root
}
`,
    ruby: `def mirrorTree(root)
  root.left, root.right = mirrorTree(root.right), mirrorTree(root.left) if root
  root
end
`,
  },
};

/** `growForest(trees: TreeNode[]) -> TreeNode[]`: each tree gets a new root (value: the old root's size) with the old tree on its left. */
export const FOREST: Solutions = {
  python: `def size(n):
    return 0 if n is None else 1 + size(n.left) + size(n.right)

def growForest(trees):
    return [TreeNode(size(t), t, None) if t else None for t in trees]
`,
  typescript: `const size = (n: TreeNode | null): number => (n ? 1 + size(n.left) + size(n.right) : 0);
export function growForest(trees: (TreeNode | null)[]): (TreeNode | null)[] {
  return trees.map((t) => (t ? new TreeNode(size(t), t, null) : null));
}
`,
  javascript: `const size = (n) => (n ? 1 + size(n.left) + size(n.right) : 0);
export function growForest(trees) {
  return trees.map((t) => (t ? new TreeNode(size(t), t, null) : null));
}
`,
  java: `class Solution {
    private int size(TreeNode n) { return n == null ? 0 : 1 + size(n.left) + size(n.right); }
    public TreeNode[] growForest(TreeNode[] trees) {
        TreeNode[] out = new TreeNode[trees.length];
        for (int i = 0; i < trees.length; i++) out[i] = trees[i] == null ? null : new TreeNode(size(trees[i]), trees[i], null);
        return out;
    }
}
`,
  cpp: `class Solution {
    int size(TreeNode* n) { return n ? 1 + size(n->left) + size(n->right) : 0; }
public:
    vector<TreeNode*> growForest(vector<TreeNode*>& trees) {
        vector<TreeNode*> out;
        for (TreeNode* t : trees) out.push_back(t ? new TreeNode(size(t), t, nullptr) : nullptr);
        return out;
    }
};
`,
  go: `func size(n *TreeNode) int {
	if n == nil {
		return 0
	}
	return 1 + size(n.Left) + size(n.Right)
}

func growForest(trees []*TreeNode) []*TreeNode {
	out := []*TreeNode{}
	for _, t := range trees {
		if t == nil {
			out = append(out, nil)
		} else {
			out = append(out, &TreeNode{Val: size(t), Left: t})
		}
	}
	return out
}
`,
  ruby: `def size(n)
  n.nil? ? 0 : 1 + size(n.left) + size(n.right)
end

def growForest(trees)
  trees.map { |t| t && TreeNode.new(size(t), t, nil) }
end
`,
};

/** `loopBack(values: int[]) -> ListNode`: a list whose last node points back at its head. */
export const CYCLE: Solutions = {
  python: `def loopBack(values):
    head = ListNode(values[0])
    tail = head
    for v in values[1:]:
        tail.next = ListNode(v)
        tail = tail.next
    tail.next = head
    return head
`,
  typescript: `export function loopBack(values: number[]): ListNode {
  const head = new ListNode(values[0]);
  let tail = head;
  for (const v of values.slice(1)) tail = tail.next = new ListNode(v);
  tail.next = head;
  return head;
}
`,
  javascript: `export function loopBack(values) {
  const head = new ListNode(values[0]);
  let tail = head;
  for (const v of values.slice(1)) tail = tail.next = new ListNode(v);
  tail.next = head;
  return head;
}
`,
  java: `class Solution {
    public ListNode loopBack(int[] values) {
        ListNode head = new ListNode(values[0]), tail = head;
        for (int i = 1; i < values.length; i++) tail = tail.next = new ListNode(values[i]);
        tail.next = head;
        return head;
    }
}
`,
  cpp: `class Solution {
public:
    ListNode* loopBack(vector<int>& values) {
        ListNode* head = new ListNode(values[0]);
        ListNode* tail = head;
        for (size_t i = 1; i < values.size(); i++) tail = tail->next = new ListNode(values[i]);
        tail->next = head;
        return head;
    }
};
`,
  go: `func loopBack(values []int) *ListNode {
	head := &ListNode{Val: values[0]}
	tail := head
	for _, v := range values[1:] {
		tail.Next = &ListNode{Val: v}
		tail = tail.Next
	}
	tail.Next = head
	return head
}
`,
  ruby: `def loopBack(values)
  head = ListNode.new(values[0])
  tail = head
  values[1..].each do |v|
    tail.next = ListNode.new(v)
    tail = tail.next
  end
  tail.next = head
  head
end
`,
};
