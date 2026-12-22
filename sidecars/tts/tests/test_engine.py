import io
import wave

import pytest

from conftest import FakeVoice, install_voice
from tts_sidecar.engine import BadText, SpeechEngine, SynthesisFailed, VoiceMissing


def engine_for(folder, fail_with=None):
    loaded = []

    def loader(path):
        voice = FakeVoice(path, fail_with)
        loaded.append(voice)
        return voice

    return SpeechEngine(folder, loader=loader, config=lambda length_scale: {"length_scale": length_scale}), loaded


def test_nothing_loads_until_the_first_synthesis(voices):
    install_voice(voices, "en_US-lessac-medium")
    engine, loaded = engine_for(voices)
    assert loaded == [] and engine.state == "idle"


def test_synthesis_returns_a_wav_and_passes_the_speed_as_length_scale(voices):
    install_voice(voices, "en_US-lessac-medium")
    engine, loaded = engine_for(voices)
    data = engine.synthesize("Tell me about a time.", "en_US-lessac-medium", 1.25)
    with wave.open(io.BytesIO(data)) as wav:
        assert wav.getframerate() == 22050 and wav.getnframes() == 100
    assert loaded[0].calls == [("Tell me about a time.", {"length_scale": 0.8})]
    assert engine.state == "ready" and engine.loaded == ["en_US-lessac-medium"]


def test_a_loaded_voice_is_reused(voices):
    install_voice(voices, "en_US-lessac-medium")
    engine, loaded = engine_for(voices)
    engine.synthesize("One.", "en_US-lessac-medium", 1.0)
    engine.synthesize("Two.", "en_US-lessac-medium", 1.0)
    assert len(loaded) == 1


def test_at_most_three_voices_stay_loaded(voices):
    for name in ["a", "b", "c", "d"]:
        install_voice(voices, f"en_US-{name}-medium")
    engine, _ = engine_for(voices)
    for name in ["a", "b", "c", "a", "d"]:
        engine.synthesize("Hi.", f"en_US-{name}-medium", 1.0)
    assert engine.loaded == ["en_US-c-medium", "en_US-a-medium", "en_US-d-medium"]


def test_a_voice_without_its_files_is_missing(voices):
    engine, _ = engine_for(voices)
    with pytest.raises(VoiceMissing):
        engine.synthesize("Hi.", "en_US-amy-medium", 1.0)


@pytest.mark.parametrize("text,voice,speed", [("   ", "en_US-lessac-medium", 1.0), ("x" * 1001, "en_US-lessac-medium", 1.0), ("Hi.", "../x", 1.0), ("Hi.", "en_US-lessac-medium", 3.0)])
def test_bad_requests_are_bad_text(voices, text, voice, speed):
    install_voice(voices, "en_US-lessac-medium")
    engine, _ = engine_for(voices)
    with pytest.raises(BadText):
        engine.synthesize(text, voice, speed)


def test_piper_errors_become_synthesis_failed(voices):
    install_voice(voices, "en_US-lessac-medium")
    engine, _ = engine_for(voices, fail_with=RuntimeError("onnx broke"))
    with pytest.raises(SynthesisFailed, match="onnx broke"):
        engine.synthesize("Hi.", "en_US-lessac-medium", 1.0)
