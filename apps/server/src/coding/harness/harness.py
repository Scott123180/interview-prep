"""Test harness for coding rounds in Python (021, 033 research R5).

Runs inside the run's container. Reads {"fn", "tests", "memory_bytes", "types"} from stdin, loads
solution.py from this folder and calls the function once per test. Each result is one line on
stdout, "@@<NONCE> <json>" with the value as JSON; the server compares it with the expected value.
ListNode and TreeNode (034) are built from arrays for the parameters "types" names, and returned
nodes are written back as arrays.
The container is the isolation boundary (docs/decisions.md D-523, D-525).
"""

import copy
import json
import os
import sys
import time
import traceback

STDOUT_MAX = 4096
NODE_MAX = 100000


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        return f"ListNode({self.val})"


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return f"TreeNode({self.val})"


class NodeLimit(Exception):
    pass


NODE_CLASSES = {"ListNode": ListNode, "TreeNode": TreeNode}


def check_return(value, returns):
    """Where the signature returns a node, the value is that node or None: a plain list does not pass."""
    many = returns in ("ListNode[]", "TreeNode[]")
    cls = NODE_CLASSES.get(returns[:-2] if many else returns)
    if cls is None:
        return
    if many:
        ok = isinstance(value, (list, tuple)) and all(v is None or isinstance(v, cls) for v in value)
        wanted = f"a list of {cls.__name__} (None for no node)"
    else:
        ok = value is None or isinstance(value, cls)
        wanted = f"a {cls.__name__} (or None for no node)"
    if not ok:
        raise NodeLimit(f"Return {wanted}, not {type(value).__name__}.")


def build_list(values):
    head = None
    for v in reversed(values):
        head = ListNode(v, head)
    return head


def build_tree(values):
    """A tree from its level order, with None for a missing child."""
    if not values:
        return None
    root = TreeNode(values[0])
    queue, i = [root], 1
    for node in queue:
        if i >= len(values):
            break
        for side in ("left", "right"):
            if i < len(values) and values[i] is not None:
                child = TreeNode(values[i])
                setattr(node, side, child)
                queue.append(child)
            i += 1
    return root


def to_argument(value, type_text):
    if type_text == "ListNode":
        return build_list(value)
    if type_text == "TreeNode":
        return build_tree(value)
    if type_text in ("ListNode[]", "TreeNode[]"):
        return [to_argument(v, type_text[:-2]) for v in value]
    return value


def list_values(head):
    values = []
    while head is not None:
        if len(values) >= NODE_MAX:
            raise NodeLimit(f"The returned list has a cycle or more than {NODE_MAX} nodes.")
        values.append(head.val)
        head = head.next
    return values


def tree_values(root):
    values, queue = [], [root]
    for node in queue:
        if len(queue) > 2 * NODE_MAX + 1:
            raise NodeLimit(f"The returned tree has a cycle or more than {NODE_MAX} nodes.")
        if node is None:
            values.append(None)
            continue
        values.append(node.val)
        queue.extend((node.left, node.right))
    while values and values[-1] is None:
        values.pop()
    return values


class CappedText:
    """Captures printed text up to a limit; the rest is dropped."""

    def __init__(self, limit):
        self.limit = limit
        self.parts = []
        self.size = 0
        self.cut = False

    def write(self, text):
        text = str(text)
        room = self.limit - self.size
        if len(text) > room:
            self.cut = True
        if room > 0:
            self.parts.append(text[:room])
            self.size += min(len(text), room)
        return len(text)

    def flush(self):
        pass

    def text(self):
        return "".join(self.parts) + ("\n… (output cut)" if self.cut else "")


def limit_memory(limit):
    try:
        import resource

        resource.setrlimit(resource.RLIMIT_AS, (limit, limit))
    except (ImportError, ValueError, OSError):
        pass


def normalize(value):
    if isinstance(value, ListNode):
        return list_values(value)
    if isinstance(value, TreeNode):
        return tree_values(value)
    if isinstance(value, (list, tuple)):
        return [normalize(v) for v in value]
    if isinstance(value, dict):
        return {str(k): normalize(v) for k, v in value.items()}
    if isinstance(value, (set, frozenset)):
        return sorted((normalize(v) for v in value), key=lambda v: json.dumps(v, sort_keys=True))
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    return repr(value)


def describe(error, solution):
    if isinstance(error, NodeLimit):
        return str(error)
    frames = [f for f in traceback.extract_tb(error.__traceback__) if f.filename == solution]
    where = f" (line {frames[-1].lineno})" if frames else ""
    if isinstance(error, SyntaxError) and error.lineno:
        where = f" (line {error.lineno})"
    detail = str(error) or ("the code used more memory than the limit allows" if isinstance(error, MemoryError) else "")
    message = f"{type(error).__name__}: {detail}" if detail else type(error).__name__
    return (message if len(message) <= 1000 else message[:999] + "…") + where


def load(solution, name):
    import importlib.util

    spec = importlib.util.spec_from_file_location("solution", solution)
    module = importlib.util.module_from_spec(spec)
    module.ListNode = ListNode
    module.TreeNode = TreeNode
    spec.loader.exec_module(module)
    fn = getattr(module, name, None)
    if not callable(fn):
        raise LookupError(f"Define a function named {name} at the top level of your code.")
    return fn


def run_test(fn, args, types, returns, real_stdout):
    captured = CappedText(STDOUT_MAX)
    sys.stdout = captured
    value, error = None, None
    start = time.perf_counter()
    try:
        arguments = [to_argument(a, t) for a, t in zip(copy.deepcopy(args), types)] if types else copy.deepcopy(args)
        result = fn(*arguments)
        if returns:
            check_return(result, returns)
        value = normalize(result)
    except BaseException as exc:  # noqa: BLE001 - the person's code may raise anything
        error = exc
    finally:
        elapsed = (time.perf_counter() - start) * 1000
        sys.stdout = real_stdout
    return value, error, elapsed, captured.text()


def main():
    config = json.loads(sys.stdin.read())
    nonce = os.environ["NONCE"]
    real_stdout = sys.stdout
    solution = os.path.join(os.path.dirname(os.path.abspath(__file__)), "solution.py")

    def emit(payload):
        real_stdout.write(f"@@{nonce} {json.dumps(payload, allow_nan=False)}\n")
        real_stdout.flush()

    limit_memory(int(config["memory_bytes"]))
    try:
        fn = load(solution, config["fn"])
    except BaseException as exc:  # noqa: BLE001
        emit({"load": str(exc) if isinstance(exc, LookupError) else describe(exc, solution)})
        return
    types = config.get("types")
    returns = config.get("returns")
    for i, args in enumerate(config["tests"]):
        value, error, elapsed, printed = run_test(fn, args, types, returns, real_stdout)
        line = {"i": i, "stdout": printed, "error": describe(error, solution) if error else None, "ms": round(elapsed, 3)}
        if error is None:
            line["value"] = value
        try:
            emit(line)
        except (TypeError, ValueError):
            emit({**line, "value": repr(value)})


main()
