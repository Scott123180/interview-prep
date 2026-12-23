"""Test harness for coding rounds (021, specs/021-coding-round/research.md R2-R3).

Reads its configuration from stdin, then loads solution.py from this folder and calls the
function once per test. Each result is one line on stdout: "@@<nonce> <json>".

This is best-effort isolation for the person's own code on their own machine, not a security
boundary (docs/decisions.md D-350).
"""

import copy
import json
import os
import sys
import time
import traceback

STDOUT_MAX = 4096
DISPLAY_MAX = 500
BLOCKED_MODULES = ("socket", "_socket", "ssl", "_ssl", "subprocess", "_posixsubprocess", "multiprocessing", "asyncio")
BLOCKED_EVENTS = (
    "socket.", "subprocess.", "os.system", "os.exec", "os.posix_spawn", "os.spawn", "os.fork",
    "os.forkpty", "pty.spawn", "ctypes.", "os.kill", "os.killpg", "urllib.Request", "webbrowser.open",
)
PATH_EVENTS = ("os.remove", "os.rmdir", "os.rename", "os.replace", "os.mkdir", "os.truncate", "shutil.rmtree", "shutil.move", "os.chmod", "os.symlink", "os.link")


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
        if room <= 0:
            self.cut = True
            return len(text)
        self.parts.append(text[:room])
        self.size += min(len(text), room)
        if len(text) > room:
            self.cut = True
        return len(text)

    def flush(self):
        pass

    def text(self):
        joined = "".join(self.parts)
        return joined + ("\n… (output cut)" if self.cut else "")


def inside(folder, path):
    try:
        real = os.path.realpath(os.fsdecode(path))
    except (TypeError, ValueError):
        return False
    return real == folder or real.startswith(folder + os.sep)


def writes(mode, flags):
    if isinstance(mode, str) and any(c in mode for c in "wax+"):
        return True
    return isinstance(flags, int) and bool(flags & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC | os.O_APPEND))


def install_guard(folder):
    for name in BLOCKED_MODULES:
        sys.modules[name] = None

    def hook(event, args):
        if event.startswith(BLOCKED_EVENTS):
            raise PermissionError(f"{event} is blocked in the code runner (no network or processes).")
        if event == "open" and args and isinstance(args[0], (str, bytes, os.PathLike)) and writes(args[1] if len(args) > 1 else None, args[2] if len(args) > 2 else None):
            if not inside(folder, args[0]):
                raise PermissionError("Writing files outside the run's folder is blocked in the code runner.")
        if event in PATH_EVENTS and args and isinstance(args[0], (str, bytes, os.PathLike)) and not inside(folder, args[0]):
            raise PermissionError(f"{event} outside the run's folder is blocked in the code runner.")

    sys.addaudithook(hook)


def limit_memory(limit):
    try:
        import resource

        resource.setrlimit(resource.RLIMIT_AS, (limit, limit))
    except (ImportError, ValueError, OSError):
        pass


def normalize(value):
    if isinstance(value, (list, tuple)):
        return [normalize(v) for v in value]
    if isinstance(value, dict):
        return {str(k): normalize(v) for k, v in value.items()}
    if isinstance(value, (set, frozenset)):
        return sorted((normalize(v) for v in value), key=lambda v: json.dumps(v, sort_keys=True))
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    return repr(value)


def same(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return a == b or abs(a - b) <= 1e-9 * max(1.0, abs(a), abs(b))
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    return a == b


def matches(actual, expected, compare):
    if compare == "unordered" and isinstance(actual, list) and isinstance(expected, list):
        key = lambda v: json.dumps(v, sort_keys=True)
        return same(sorted(actual, key=key), sorted(expected, key=key))
    return same(actual, expected)


def display(value):
    try:
        text = json.dumps(value)
    except (TypeError, ValueError):
        text = repr(value)
    return text if len(text) <= DISPLAY_MAX else text[: DISPLAY_MAX - 1] + "…"


def describe(error, solution):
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
    spec.loader.exec_module(module)
    fn = getattr(module, name, None)
    if not callable(fn):
        raise LookupError(f"Define a function named {name} at the top level of your code.")
    return fn


def run_test(fn, test, compare, real_stdout):
    captured = CappedText(STDOUT_MAX)
    sys.stdout = captured
    actual, error = None, None
    start = time.perf_counter()
    try:
        actual = normalize(fn(*copy.deepcopy(test["args"])))
    except BaseException as exc:  # noqa: BLE001 - the person's code may raise anything
        error = exc
    finally:
        elapsed = (time.perf_counter() - start) * 1000
        sys.stdout = real_stdout
    return actual, error, elapsed, captured.text()


def main():
    config = json.loads(sys.stdin.read())
    nonce = config["nonce"]
    real_stdout = sys.stdout
    folder = os.path.realpath(os.path.dirname(os.path.abspath(__file__)))
    solution = os.path.join(folder, "solution.py")

    def emit(payload):
        real_stdout.write(f"@@{nonce} {json.dumps(payload)}\n")
        real_stdout.flush()

    limit_memory(int(config["memory_bytes"]))
    install_guard(folder)
    try:
        fn = load(solution, config["fn"])
    except BaseException as exc:  # noqa: BLE001
        emit({"load": str(exc) if isinstance(exc, LookupError) else describe(exc, solution)})
        return
    for i, test in enumerate(config["tests"]):
        actual, error, elapsed, printed = run_test(fn, test, config["compare"], real_stdout)
        passed = error is None and matches(actual, test["expected"], config["compare"])
        emit({"i": i, "passed": passed, "actual": None if error else display(actual), "stdout": printed, "error": describe(error, solution) if error else None, "ms": round(elapsed, 3)})


main()
