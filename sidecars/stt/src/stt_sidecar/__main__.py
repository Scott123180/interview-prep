"""Entry point: `python -m stt_sidecar --model small --device auto [--port 0]`.

Prints one JSON line when listening (`{"event":"listening","port":N}`) and exits when its stdin
closes, so it never outlives the app that started it.
"""

import argparse
import importlib.util
import json
import sys
import threading
from collections.abc import Callable
from typing import Any, TextIO

from .preload import preload_nvidia_libs

SETUP = "uv sync --project sidecars/stt (add --extra cuda for an NVIDIA GPU)"


def _emit(out: TextIO, event: dict[str, Any]) -> None:
    out.write(json.dumps(event) + "\n")
    out.flush()


def _args(argv: list[str] | None) -> argparse.Namespace:
    from .engine import DEVICES, VALID_MODELS  # noqa: PLC0415

    parser = argparse.ArgumentParser(prog="stt_sidecar")
    parser.add_argument("--model", default="small", choices=sorted(VALID_MODELS))
    parser.add_argument("--device", default="auto", choices=DEVICES)
    parser.add_argument("--port", type=int, default=0)
    return parser.parse_args(argv)


def _watch_stdin(stdin: TextIO, stop: Callable[[], None]) -> None:
    def run() -> None:
        while stdin.read(4096):
            pass
        stop()

    threading.Thread(target=run, daemon=True).start()


def main(
    argv: list[str] | None = None,
    out: TextIO = sys.stdout,
    stdin: TextIO = sys.stdin,
    find_spec: Callable[[str], object | None] = importlib.util.find_spec,
) -> int:
    if find_spec("faster_whisper") is None:
        _emit(out, {"event": "error", "kind": "not_installed", "message": f"faster-whisper is not installed. Run: {SETUP}"})
        return 3
    args = _args(argv)
    if find_spec("nvidia") is not None:
        preload_nvidia_libs()
    from .engine import TranscriptionEngine  # noqa: PLC0415
    from .server import SidecarApp, make_server  # noqa: PLC0415

    server = make_server(SidecarApp(TranscriptionEngine(args.model, device=args.device)), port=args.port)
    _emit(out, {"event": "listening", "port": server.server_address[1]})
    _watch_stdin(stdin, server.shutdown)
    try:
        server.serve_forever(poll_interval=0.05)
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
