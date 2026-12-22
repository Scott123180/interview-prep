import json
import threading
import urllib.error
import urllib.request

import pytest

from stt_sidecar.engine import BadAudio, DownloadNeeded, NoGpu, TranscriptionResult
from stt_sidecar.server import SidecarApp, make_server


class FakeEngine:
    """Engine stand-in: no model, no faster-whisper."""

    def __init__(self, error=None):
        self.error = error
        self.state = "idle"
        self.device = None
        self.model_id = "small"
        self.received = []

    def transcribe(self, data):
        self.received.append(data)
        if self.error is not None:
            raise self.error
        self.state, self.device = "ready", "cpu"
        return TranscriptionResult(
            text="hello", duration=1.5, segments=[{"start": 0.0, "end": 1.0, "text": "hello"}],
            words=[{"start": 0.0, "end": 1.0, "word": "hello"}], model="small", device="cpu",
        )


@pytest.fixture
def serve():
    servers = []

    def start(engine, downloader=None):
        app = SidecarApp(engine, downloader=downloader or (lambda _m: None))
        server = make_server(app, port=0)
        threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True).start()
        servers.append(server)
        return f"http://127.0.0.1:{server.server_address[1]}", app

    yield start
    for server in servers:
        server.shutdown()
        server.server_close()


def call(url, method="GET", body=None):
    request = urllib.request.Request(url, data=body, method=method)
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            return response.status, json.loads(response.read())
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read())


def test_health_reports_state_model_and_device(serve):
    url, _ = serve(FakeEngine())
    assert call(f"{url}/health") == (200, {"state": "idle", "model": "small", "device": None, "error": None})


def test_transcribe_returns_the_transcript_as_json(serve):
    engine = FakeEngine()
    url, _ = serve(engine)
    status, body = call(f"{url}/transcribe", "POST", b"\x1a\x45\xdf\xa3")
    assert status == 200
    assert body["text"] == "hello"
    assert body["duration"] == 1.5
    assert body["words"] == [{"start": 0.0, "end": 1.0, "word": "hello"}]
    assert engine.received == [b"\x1a\x45\xdf\xa3"]


def test_empty_body_is_bad_audio(serve):
    url, _ = serve(FakeEngine())
    status, body = call(f"{url}/transcribe", "POST", b"")
    assert status == 400
    assert body["error"]["kind"] == "bad_audio"


def test_bad_audio_from_the_engine_is_400(serve):
    url, _ = serve(FakeEngine(BadAudio("cannot decode")))
    assert call(f"{url}/transcribe", "POST", b"x")[0] == 400


def test_model_not_downloaded_is_409_download_needed(serve):
    url, _ = serve(FakeEngine(DownloadNeeded("small")))
    status, body = call(f"{url}/transcribe", "POST", b"x")
    assert (status, body["error"]["kind"]) == (409, "download_needed")


def test_no_gpu_is_500_and_shows_in_health(serve):
    url, _ = serve(FakeEngine(NoGpu("No usable GPU")))
    status, body = call(f"{url}/transcribe", "POST", b"x")
    assert (status, body["error"]["kind"]) == (500, "no_gpu")
    health = call(f"{url}/health")[1]
    assert health["state"] == "failed"
    assert health["error"]["kind"] == "no_gpu"


def test_download_runs_in_the_background_then_reports_idle(serve):
    started, release = threading.Event(), threading.Event()

    def downloader(_model):
        started.set()
        release.wait(5)

    url, app = serve(FakeEngine(), downloader)
    status, body = call(f"{url}/download", "POST", b"")
    assert status == 202
    started.wait(5)
    assert call(f"{url}/health")[1]["state"] == "downloading"
    assert call(f"{url}/transcribe", "POST", b"x")[1]["error"]["kind"] == "downloading"
    release.set()
    app.wait_for_download(5)
    assert call(f"{url}/health")[1]["state"] == "idle"


def test_a_failed_download_is_reported(serve):
    def downloader(_model):
        raise OSError("network unreachable")

    url, app = serve(FakeEngine(), downloader)
    call(f"{url}/download", "POST", b"")
    app.wait_for_download(5)
    health = call(f"{url}/health")[1]
    assert health["state"] == "failed"
    assert health["error"]["kind"] == "download_failed"


def test_unknown_paths_are_404(serve):
    url, _ = serve(FakeEngine())
    assert call(f"{url}/nope")[0] == 404


def test_server_binds_loopback_only():
    server = make_server(SidecarApp(FakeEngine()), port=0)
    try:
        assert server.server_address[0] == "127.0.0.1"
    finally:
        server.server_close()
