"""HTTP API on 127.0.0.1 (specs/017-spoken-voice/contracts/sidecar.md).

Standard library only, like the speech-to-text sidecar. One synthesis runs at a time; /health
answers meanwhile.
"""

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from .engine import BadText, SynthesisFailed, VoiceMissing
from .voices import list_voices

MAX_BODY = 64 * 1024

_STATUS = {BadText: (400, "bad_text"), VoiceMissing: (404, "voice_missing"), SynthesisFailed: (500, "failed")}


def _error(kind: str, message: str) -> dict[str, Any]:
    return {"error": {"kind": kind, "message": message}}


def _request(body: bytes) -> tuple[str, str, float]:
    try:
        data = json.loads(body or b"{}")
    except ValueError as exc:
        raise BadText("The request is not JSON.") from exc
    text, voice, speed = data.get("text"), data.get("voice"), data.get("speed", 1.0)
    if not isinstance(text, str) or not isinstance(voice, str) or not isinstance(speed, (int, float)):
        raise BadText("Send text, voice and speed.")
    return text, voice, float(speed)


class SidecarApp:
    """State shared by the request handlers: the engine, the synthesis lock, the last failure."""

    def __init__(self, engine: Any) -> None:
        self.engine = engine
        self._lock = threading.Lock()
        self.error: dict[str, str] | None = None

    def health(self) -> dict[str, Any]:
        return {"state": "failed" if self.error else self.engine.state, "loaded": self.engine.loaded, "error": self.error}

    def voices(self) -> dict[str, Any]:
        return {"voices": list_voices(self.engine.voices_dir)}

    def synthesize(self, body: bytes) -> tuple[int, dict[str, Any] | bytes]:
        try:
            text, voice, speed = _request(body)
            with self._lock:
                audio = self.engine.synthesize(text, voice, speed)
        except (BadText, VoiceMissing, SynthesisFailed) as exc:
            status, kind = _STATUS[type(exc)]
            if status == 500:
                self.error = {"kind": kind, "message": str(exc)}
            return status, _error(kind, str(exc))
        except Exception as exc:  # noqa: BLE001 (answer plainly instead of dropping the connection)
            self.error = {"kind": "failed", "message": str(exc)}
            return 500, _error("failed", f"Text to speech failed: {exc}")
        self.error = None
        return 200, audio


class _Handler(BaseHTTPRequestHandler):
    server: "_Server"

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002 (stdlib signature)
        return  # quiet: the app reads only the handshake line

    def _send(self, status: int, body: dict[str, Any] | bytes) -> None:
        payload, kind = (body, "audio/wav") if isinstance(body, bytes) else (json.dumps(body).encode(), "application/json")
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def _body(self) -> bytes:
        length = int(self.headers.get("Content-Length") or 0)
        return self.rfile.read(min(length, MAX_BODY)) if length > 0 else b""

    def do_GET(self) -> None:  # noqa: N802 (stdlib name)
        app = self.server.app
        if self.path == "/health":
            return self._send(200, app.health())
        if self.path == "/voices":
            return self._send(200, app.voices())
        self._send(404, _error("not_found", f"No route {self.path}"))

    def do_POST(self) -> None:  # noqa: N802 (stdlib name)
        body = self._body()
        if self.path == "/synthesize":
            return self._send(*self.server.app.synthesize(body))
        self._send(404, _error("not_found", f"No route {self.path}"))


class _Server(ThreadingHTTPServer):
    daemon_threads = True
    app: SidecarApp


def make_server(app: SidecarApp, port: int = 0) -> _Server:
    """A server on 127.0.0.1 only; port 0 lets the OS choose a free port."""
    server = _Server(("127.0.0.1", port), _Handler)
    server.app = app
    return server
