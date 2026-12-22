"""Shared fakes: no test imports piper or loads a voice model."""

import json
import threading
import urllib.error
import urllib.request

import pytest


class FakeVoice:
    """Stands in for piper.voice.PiperVoice: writes a short silent WAV and records each call."""

    def __init__(self, path, fail_with=None):
        self.path = path
        self.fail_with = fail_with
        self.calls = []

    def synthesize_wav(self, text, wav_file, syn_config=None):
        self.calls.append((text, syn_config))
        if self.fail_with is not None:
            raise self.fail_with
        wav_file.setframerate(22050)
        wav_file.setsampwidth(2)
        wav_file.setnchannels(1)
        wav_file.writeframes(b"\x00\x00" * 100)


def install_voice(folder, voice_id, language="en_US", quality="medium"):
    (folder / f"{voice_id}.onnx").write_bytes(b"model")
    config = {"language": {"code": language}, "audio": {"quality": quality, "sample_rate": 22050}}
    (folder / f"{voice_id}.onnx.json").write_text(json.dumps(config))


@pytest.fixture
def voices(tmp_path):
    folder = tmp_path / "voices"
    folder.mkdir()
    return folder


@pytest.fixture
def serve():
    servers = []

    def start(app):
        from tts_sidecar.server import make_server

        server = make_server(app, port=0)
        threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True).start()
        servers.append(server)
        return f"http://127.0.0.1:{server.server_address[1]}"

    yield start
    for server in servers:
        server.shutdown()
        server.server_close()


def call(url, method="GET", body=None):
    """(status, content type, body bytes) of one request."""
    data = json.dumps(body).encode() if isinstance(body, dict) else body
    request = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            return response.status, response.headers.get("Content-Type"), response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers.get("Content-Type"), error.read()
