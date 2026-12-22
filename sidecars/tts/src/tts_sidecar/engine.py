"""Piper synthesis with lazily loaded voices (pattern of open-language's PiperTTSProvider)."""

import contextlib
import io
import wave
from collections import OrderedDict
from collections.abc import Callable
from pathlib import Path
from typing import Any

from .voices import valid_voice_id, voice_files

MAX_TEXT = 1000
MAX_LOADED = 3
MIN_SPEED, MAX_SPEED = 0.5, 2.0


class BadText(Exception):
    """Empty or too long text, a bad speed or a bad voice id."""


class VoiceMissing(Exception):
    """The voice's two files are not in the voices folder."""


class SynthesisFailed(Exception):
    """Piper raised while loading or speaking."""


def _load_piper(path: Path) -> Any:
    from piper_tts.voice import PiperVoice  # noqa: PLC0415 (only when a voice is first used)

    return PiperVoice.load(str(path))


def _piper_config(length_scale: float) -> Any:
    from piper_tts.config import SynthesisConfig  # noqa: PLC0415

    return SynthesisConfig(length_scale=length_scale)


class SpeechEngine:
    """Speaks text with a voice from the folder; keeps the last few voices loaded."""

    def __init__(self, voices_dir: Path, loader: Callable[[Path], Any] = _load_piper, config: Callable[[float], Any] = _piper_config) -> None:
        self.voices_dir = Path(voices_dir).expanduser()
        self._loader = loader
        self._config = config
        self._voices: OrderedDict[str, Any] = OrderedDict()

    @property
    def state(self) -> str:
        return "ready" if self._voices else "idle"

    @property
    def loaded(self) -> list[str]:
        return list(self._voices)

    def _voice(self, voice_id: str) -> Any:
        if voice_id in self._voices:
            self._voices.move_to_end(voice_id)
            return self._voices[voice_id]
        files = voice_files(self.voices_dir, voice_id)
        if files is None:
            raise VoiceMissing(f"The voice {voice_id} is not in {self.voices_dir}.")
        self._voices[voice_id] = self._loader(files[0])
        while len(self._voices) > MAX_LOADED:
            self._voices.popitem(last=False)
        return self._voices[voice_id]

    def _wav(self, voice: Any, text: str, speed: float) -> bytes:
        buffer = io.BytesIO()
        wav = wave.open(buffer, "wb")  # noqa: SIM115 (closed below; a failed synthesis must not mask its error)
        try:
            voice.synthesize_wav(text, wav, syn_config=self._config(round(1 / speed, 3)))
            wav.close()
        except Exception:
            with contextlib.suppress(wave.Error):  # a header never written cannot close; keep Piper's error
                wav.close()
            raise
        return buffer.getvalue()

    def synthesize(self, text: str, voice_id: str, speed: float) -> bytes:
        text = text.strip()
        if not text or len(text) > MAX_TEXT:
            raise BadText(f"Text must be 1 to {MAX_TEXT} characters.")
        if not valid_voice_id(voice_id):
            raise BadText("That is not a voice name.")
        if not MIN_SPEED <= speed <= MAX_SPEED:
            raise BadText(f"Speed must be between {MIN_SPEED} and {MAX_SPEED}.")
        try:
            voice = self._voice(voice_id)
            return self._wav(voice, text, speed)
        except (VoiceMissing, BadText):
            raise
        except Exception as exc:  # noqa: BLE001 (any Piper error is a failed synthesis)
            raise SynthesisFailed(str(exc)) from exc
