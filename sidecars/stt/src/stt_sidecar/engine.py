"""faster-whisper wrapper: GPU first, CPU int8 fallback, lazy load, no automatic download.

Adapted from ~/git/speech-to-text (src/transcription/engine.py, `TranscriptionEngine`). Changes
for Interview Prep: a device setting (auto keeps the GPU → CPU chain; cuda fails plainly; cpu
skips the GPU), lazy loading, `local_files_only` (downloads happen only on request), decoding
from bytes, English with word timestamps, and injectable factories so tests never load a model.
"""

import io
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Any

VALID_MODELS = frozenset({"tiny", "base", "small", "medium", "large-v3"})
DEVICES = ("auto", "cuda", "cpu")

_CUDA_CANDIDATES = [("cuda", "float16"), ("cuda", "int8_float16")]
_CPU = ("cpu", "int8")
# CTranslate2 loads GPU libraries on first inference, so these errors surface in transcribe().
_CUDA_ERROR_KEYWORDS = ("cuda", "cublas", "libcuda", "cufft", "cudnn")
SAMPLE_RATE = 16_000


class DownloadNeeded(Exception):
    """The model is not in the local cache; it is downloaded only when the person asks."""


class NoGpu(Exception):
    """Device `cuda` was chosen and no usable GPU was found."""


class BadAudio(Exception):
    """The audio was empty or could not be decoded."""


class TranscriptionFailed(Exception):
    """Loading or running the model failed."""


@dataclass
class TranscriptionResult:
    text: str
    duration: float
    segments: list[dict[str, Any]]
    words: list[dict[str, Any]]
    model: str
    device: str


def _whisper_model(model_id: str, device: str, compute_type: str) -> Any:
    from faster_whisper import WhisperModel  # noqa: PLC0415 (imported only when a model loads)

    return WhisperModel(model_id, device=device, compute_type=compute_type, local_files_only=True)


def is_cached(model_id: str) -> bool:
    from faster_whisper.utils import download_model  # noqa: PLC0415

    try:
        download_model(model_id, local_files_only=True)
    except Exception:  # noqa: BLE001 (any lookup failure means "not here")
        return False
    return True


def download(model_id: str) -> None:
    from faster_whisper.utils import download_model  # noqa: PLC0415

    download_model(model_id)


def decode(data: bytes) -> Sequence[float]:
    from faster_whisper import decode_audio  # noqa: PLC0415

    return decode_audio(io.BytesIO(data), sampling_rate=SAMPLE_RATE)


def _is_cuda_runtime_error(exc: Exception) -> bool:
    return any(keyword in str(exc).lower() for keyword in _CUDA_ERROR_KEYWORDS)


def _r(value: float) -> float:
    return round(float(value), 2)


class TranscriptionEngine:
    """One faster-whisper model, loaded on first use. Not thread-safe: callers serialize."""

    def __init__(
        self,
        model_id: str,
        device: str = "auto",
        factory: Callable[[str, str, str], Any] = _whisper_model,
        cached: Callable[[str], bool] = is_cached,
        decoder: Callable[[bytes], Sequence[float]] = decode,
    ) -> None:
        if model_id not in VALID_MODELS:
            raise ValueError(f"Unknown model: '{model_id}'")
        if device not in DEVICES:
            raise ValueError(f"Unknown device: '{device}'")
        self.model_id = model_id
        self._setting = device
        self._factory = factory
        self._cached = cached
        self._decoder = decoder
        self._model: Any = None
        self.device: str | None = None
        self.state = "idle"

    def load(self) -> None:
        if self._model is not None:
            return
        if not self._cached(self.model_id):
            raise DownloadNeeded(self.model_id)
        self.state = "loading"
        try:
            self.device, self._model = self._load_model()
        except Exception:
            self.state = "idle"
            raise
        self.state = "ready"

    def _load_model(self) -> tuple[str, Any]:
        if self._setting != "cpu":
            for device, compute_type in _CUDA_CANDIDATES:
                try:
                    return device, self._factory(self.model_id, device, compute_type)
                except (RuntimeError, ValueError):
                    continue
            if self._setting == "cuda":
                raise NoGpu("No usable GPU was found for the speech model. Choose Automatic or CPU.")
        return self._load_cpu()

    def _load_cpu(self) -> tuple[str, Any]:
        try:
            return _CPU[0], self._factory(self.model_id, *_CPU)
        except Exception as exc:
            raise TranscriptionFailed(f"Failed to load model '{self.model_id}': {exc}") from exc

    def _run(self, audio: Sequence[float]) -> TranscriptionResult:
        segments, _info = self._model.transcribe(audio, language="en", word_timestamps=True)
        seg_out: list[dict[str, Any]] = []
        words: list[dict[str, Any]] = []
        for seg in segments:
            seg_out.append({"start": _r(seg.start), "end": _r(seg.end), "text": seg.text.strip()})
            words.extend({"start": _r(w.start), "end": _r(w.end), "word": w.word.strip()} for w in seg.words or [])
        text = " ".join(s["text"] for s in seg_out).strip()
        duration = round(len(audio) / SAMPLE_RATE, 2)
        return TranscriptionResult(text, duration, seg_out, words, self.model_id, self.device or "cpu")

    def _decode(self, data: bytes) -> Sequence[float]:
        try:
            audio = self._decoder(data)
        except Exception as exc:
            raise BadAudio(f"The recording could not be decoded: {exc}") from exc
        if len(audio) == 0:
            raise BadAudio("The recording is empty.")
        return audio

    def transcribe(self, data: bytes) -> TranscriptionResult:
        audio = self._decode(data)
        self.load()
        try:
            return self._run(audio)
        except Exception as exc:
            # Lazy CUDA failure on first inference: switch to the CPU and retry once (auto only).
            if self.device != "cpu" and _is_cuda_runtime_error(exc):
                if self._setting == "cuda":
                    raise NoGpu(f"The GPU could not run the speech model: {exc}") from exc
                self.device, self._model = self._load_cpu()
                try:
                    return self._run(audio)
                except Exception as retry_exc:
                    raise TranscriptionFailed(str(retry_exc)) from retry_exc
            raise TranscriptionFailed(str(exc)) from exc
