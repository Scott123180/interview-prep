"""HTTP API on 127.0.0.1 (specs/016-voice-answers/contracts/sidecar.md).

Standard library only: three endpoints need no framework. One transcription runs at a time
(WhisperModel is not thread-safe); /health answers meanwhile.
"""

import json
import threading
from collections.abc import Callable
from dataclasses import asdict
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from .engine import BadAudio, DownloadNeeded, NoGpu, TranscriptionFailed, download

MAX_BODY = 64 * 1024 * 1024

_STATUS = {BadAudio: (400, "bad_audio"), DownloadNeeded: (409, "download_needed"), NoGpu: (500, "no_gpu")}


class SidecarApp:
    """State shared by the request handlers: the engine, the transcription lock, downloads."""

    def __init__(self, engine: Any, downloader: Callable[[str], None] = download) -> None:
        self.engine = engine
        self._downloader = downloader
        self._lock = threading.Lock()
        self._download: threading.Thread | None = None
        self.error: dict[str, str] | None = None

    @property
    def downloading(self) -> bool:
        return self._download is not None and self._download.is_alive()

    def health(self) -> dict[str, Any]:
        state = "downloading" if self.downloading else "failed" if self.error else self.engine.state
        return {"state": state, "model": self.engine.model_id, "device": self.engine.device, "error": self.error}

    def start_download(self) -> None:
        if self.downloading:
            return
        self.error = None
        self._download = threading.Thread(target=self._run_download, daemon=True)
        self._download.start()

    def _run_download(self) -> None:
        try:
            self._downloader(self.engine.model_id)
        except Exception as exc:  # noqa: BLE001 (reported through /health)
            self.error = {"kind": "download_failed", "message": f"The model download failed: {exc}"}

    def wait_for_download(self, timeout: float) -> None:
        if self._download is not None:
            self._download.join(timeout)

    def transcribe(self, data: bytes) -> tuple[int, dict[str, Any]]:
        if self.downloading:
            return 409, _error("downloading", "The speech model is still downloading.")
        if not data:
            return 400, _error("bad_audio", "The recording is empty.")
        with self._lock:
            return self._transcribe_locked(data)

    def _transcribe_locked(self, data: bytes) -> tuple[int, dict[str, Any]]:
        try:
            result = self.engine.transcribe(data)
        except (BadAudio, DownloadNeeded, NoGpu, TranscriptionFailed) as exc:
            status, kind = _STATUS.get(type(exc), (500, "failed"))
            if status == 500:
                self.error = {"kind": kind, "message": str(exc)}
            return status, _error(kind, str(exc))
        except Exception as exc:  # noqa: BLE001 (answer plainly instead of dropping the connection)
            self.error = {"kind": "failed", "message": str(exc)}
            return 500, _error("failed", f"Speech to text failed: {exc}")
        self.error = None
        return 200, asdict(result)


def _error(kind: str, message: str) -> dict[str, Any]:
    return {"error": {"kind": kind, "message": message}}


class _Handler(BaseHTTPRequestHandler):
    server: "_Server"

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002 (stdlib signature)
        return  # quiet: the app reads only the handshake line

    def _send(self, status: int, body: dict[str, Any]) -> None:
        payload = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def _body(self) -> bytes:
        length = int(self.headers.get("Content-Length") or 0)
        return self.rfile.read(min(length, MAX_BODY)) if length > 0 else b""

    def do_GET(self) -> None:  # noqa: N802 (stdlib name)
        if self.path == "/health":
            return self._send(200, self.server.app.health())
        self._send(404, _error("not_found", f"No route {self.path}"))

    def do_POST(self) -> None:  # noqa: N802 (stdlib name)
        app = self.server.app
        if self.path == "/transcribe":
            return self._send(*app.transcribe(self._body()))
        if self.path == "/download":
            self._body()
            app.start_download()
            return self._send(202, app.health())
        self._send(404, _error("not_found", f"No route {self.path}"))


class _Server(ThreadingHTTPServer):
    daemon_threads = True
    app: SidecarApp


def make_server(app: SidecarApp, port: int = 0) -> _Server:
    """A server on 127.0.0.1 only; port 0 lets the OS choose a free port."""
    server = _Server(("127.0.0.1", port), _Handler)
    server.app = app
    return server
