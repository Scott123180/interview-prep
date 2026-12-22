import pytest
from conftest import FakeModel, hello_segments

from stt_sidecar.engine import BadAudio, DownloadNeeded, NoGpu, TranscriptionEngine, TranscriptionFailed


def make_engine(device="auto", fail=(), model=None, cached=True, decoded=(0.0,) * 16000):
    """An engine whose model factory fails for the (device, compute_type) pairs in `fail`."""
    attempts = []
    model = model or FakeModel(hello_segments())

    def factory(model_id, device, compute_type):
        attempts.append((device, compute_type))
        if (device, compute_type) in fail:
            raise RuntimeError(f"cannot use {device} {compute_type}")
        return model

    engine = TranscriptionEngine(
        "small", device=device, factory=factory, cached=lambda _m: cached, decoder=lambda _b: list(decoded)
    )
    return engine, attempts


def test_model_is_not_loaded_until_first_use():
    engine, attempts = make_engine()
    assert attempts == []
    assert engine.state == "idle"


def test_auto_device_prefers_cuda_float16():
    engine, attempts = make_engine()
    engine.load()
    assert attempts == [("cuda", "float16")]
    assert engine.device == "cuda"
    assert engine.state == "ready"


def test_auto_device_falls_back_through_int8_float16_to_cpu_int8():
    engine, attempts = make_engine(fail={("cuda", "float16"), ("cuda", "int8_float16")})
    engine.load()
    assert attempts == [("cuda", "float16"), ("cuda", "int8_float16"), ("cpu", "int8")]
    assert engine.device == "cpu"


def test_cuda_device_fails_plainly_instead_of_falling_back_to_cpu():
    engine, attempts = make_engine(device="cuda", fail={("cuda", "float16"), ("cuda", "int8_float16")})
    with pytest.raises(NoGpu):
        engine.load()
    assert ("cpu", "int8") not in attempts


def test_cpu_device_loads_int8_on_cpu_only():
    engine, attempts = make_engine(device="cpu")
    engine.load()
    assert attempts == [("cpu", "int8")]


def test_cpu_failure_is_a_transcription_failure():
    engine, _ = make_engine(device="cpu", fail={("cpu", "int8")})
    with pytest.raises(TranscriptionFailed):
        engine.load()


def test_a_model_missing_from_the_cache_needs_a_download():
    engine, attempts = make_engine(cached=False)
    with pytest.raises(DownloadNeeded):
        engine.transcribe(b"audio")
    assert attempts == []


def test_transcribe_returns_text_duration_segments_and_words():
    engine, _ = make_engine()
    result = engine.transcribe(b"audio")
    assert result.text == "Um, hello there."
    assert result.duration == 1.0
    assert result.segments == [{"start": 0.0, "end": 3.6, "text": "Um, hello there."}]
    assert result.words[0] == {"start": 0.0, "end": 0.4, "word": "Um,"}
    assert len(result.words) == 3
    assert result.device == "cuda"
    assert result.model == "small"


def test_transcribe_asks_for_english_with_word_timestamps():
    model = FakeModel(hello_segments())
    engine, _ = make_engine(model=model)
    engine.transcribe(b"audio")
    assert model.calls[0]["language"] == "en"
    assert model.calls[0]["word_timestamps"] is True


def test_lazy_cuda_runtime_error_reloads_on_cpu_and_retries_once():
    broken = FakeModel(fail_with=RuntimeError("Library libcublas.so.12 is not found"))
    working = FakeModel(hello_segments())
    models = iter([broken, working])
    engine = TranscriptionEngine(
        "small", device="auto", factory=lambda *_: next(models), cached=lambda _m: True, decoder=lambda _b: [0.0] * 16000
    )
    result = engine.transcribe(b"audio")
    assert result.text == "Um, hello there."
    assert engine.device == "cpu"


def test_lazy_cuda_error_with_cuda_device_is_no_gpu():
    broken = FakeModel(fail_with=RuntimeError("CUDA failed with error"))
    engine, _ = make_engine(device="cuda", model=broken)
    with pytest.raises(NoGpu):
        engine.transcribe(b"audio")


def test_other_errors_during_transcription_are_failures():
    engine, _ = make_engine(model=FakeModel(fail_with=ValueError("boom")))
    with pytest.raises(TranscriptionFailed, match="boom"):
        engine.transcribe(b"audio")


def test_undecodable_audio_is_bad_audio():
    def decoder(_data):
        raise ValueError("Invalid data found when processing input")

    engine = TranscriptionEngine("small", factory=lambda *_: FakeModel(), cached=lambda _m: True, decoder=decoder)
    with pytest.raises(BadAudio):
        engine.transcribe(b"not audio")


def test_empty_audio_is_bad_audio():
    engine, _ = make_engine(decoded=())
    with pytest.raises(BadAudio):
        engine.transcribe(b"audio")


def test_unknown_model_or_device_is_refused():
    with pytest.raises(ValueError):
        TranscriptionEngine("huge")
    with pytest.raises(ValueError):
        TranscriptionEngine("small", device="tpu")
