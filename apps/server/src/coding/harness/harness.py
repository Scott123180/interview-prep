"""Test harness for coding rounds in Python (021, 033 research R5).

Runs inside the run's container. Reads {"fn", "tests", "memory_bytes"} from stdin, loads
solution.py from this folder and calls the function once per test. Each result is one line on
stdout, "@@<NONCE> <json>" with the value as JSON; the server compares it with the expected value.
The container is the isolation boundary (docs/decisions.md D-523, D-525).
"""

import copy
import json
import os
import sys
import time
import traceback

STDOUT_MAX = 4096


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


def run_test(fn, args, real_stdout):
    captured = CappedText(STDOUT_MAX)
    sys.stdout = captured
    value, error = None, None
    start = time.perf_counter()
    try:
        value = normalize(fn(*copy.deepcopy(args)))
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
    for i, args in enumerate(config["tests"]):
        value, error, elapsed, printed = run_test(fn, args, real_stdout)
        line = {"i": i, "stdout": printed, "error": describe(error, solution) if error else None, "ms": round(elapsed, 3)}
        if error is None:
            line["value"] = value
        try:
            emit(line)
        except (TypeError, ValueError):
            emit({**line, "value": repr(value)})


main()
