import json

from conftest import call, install_voice
from tts_sidecar.engine import BadText, SynthesisFailed, VoiceMissing
from tts_sidecar.server import SidecarApp


class FakeEngine:
    def __init__(self, voices, error=None):
        self.voices_dir = voices
        self.error = error
        self.state = "idle"
        self.loaded = []
        self.received = []

    def synthesize(self, text, voice, speed):
        self.received.append((text, voice, speed))
        if self.error is not None:
            raise self.error
        self.state, self.loaded = "ready", [voice]
        return b"RIFFfake"


def test_health_reports_the_state_and_loaded_voices(serve, voices):
    url = serve(SidecarApp(FakeEngine(voices)))
    status, _, body = call(f"{url}/health")
    assert status == 200 and json.loads(body) == {"state": "idle", "loaded": [], "error": None}


def test_voices_lists_the_installed_voices(serve, voices):
    install_voice(voices, "en_US-lessac-medium")
    url = serve(SidecarApp(FakeEngine(voices)))
    status, _, body = call(f"{url}/voices")
    assert status == 200 and [v["id"] for v in json.loads(body)["voices"]] == ["en_US-lessac-medium"]


def test_synthesize_answers_wav_bytes(serve, voices):
    engine = FakeEngine(voices)
    url = serve(SidecarApp(engine))
    status, content_type, body = call(f"{url}/synthesize", "POST", {"text": "Hello.", "voice": "en_US-lessac-medium", "speed": 1.1})
    assert (status, content_type, body) == (200, "audio/wav", b"RIFFfake")
    assert engine.received == [("Hello.", "en_US-lessac-medium", 1.1)]


def test_bad_json_and_bad_fields_are_bad_text(serve, voices):
    url = serve(SidecarApp(FakeEngine(voices)))
    assert call(f"{url}/synthesize", "POST", b"{not json")[0] == 400
    status, _, body = call(f"{url}/synthesize", "POST", {"text": 3, "voice": "v", "speed": 1})
    assert status == 400 and json.loads(body)["error"]["kind"] == "bad_text"


def test_engine_errors_map_to_status_codes(serve, voices):
    for error, expected in [(BadText("empty"), (400, "bad_text")), (VoiceMissing("gone"), (404, "voice_missing")), (SynthesisFailed("boom"), (500, "failed"))]:
        url = serve(SidecarApp(FakeEngine(voices, error)))
        status, _, body = call(f"{url}/synthesize", "POST", {"text": "Hi.", "voice": "en_US-lessac-medium", "speed": 1.0})
        assert (status, json.loads(body)["error"]["kind"]) == expected


def test_a_failure_is_reported_by_health_until_the_next_success(serve, voices):
    app = SidecarApp(FakeEngine(voices, SynthesisFailed("boom")))
    url = serve(app)
    call(f"{url}/synthesize", "POST", {"text": "Hi.", "voice": "v", "speed": 1.0})
    assert json.loads(call(f"{url}/health")[2])["state"] == "failed"


def test_unknown_paths_are_404(serve, voices):
    url = serve(SidecarApp(FakeEngine(voices)))
    assert call(f"{url}/nope")[0] == 404
    assert call(f"{url}/nope", "POST", {})[0] == 404


def test_the_server_binds_loopback_only(voices):
    from tts_sidecar.server import make_server

    server = make_server(SidecarApp(FakeEngine(voices)), port=0)
    try:
        assert server.server_address[0] == "127.0.0.1"
    finally:
        server.server_close()
