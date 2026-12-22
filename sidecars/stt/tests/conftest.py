"""Shared fakes: no test loads a model, imports faster-whisper or touches a microphone."""

from dataclasses import dataclass, field


@dataclass
class FakeWord:
    start: float
    end: float
    word: str


@dataclass
class FakeSegment:
    start: float
    end: float
    text: str
    words: list = field(default_factory=list)


class FakeModel:
    """Stands in for faster_whisper.WhisperModel; `fail_with` raises during iteration."""

    def __init__(self, segments=None, fail_with=None):
        self.segments = segments or []
        self.fail_with = fail_with
        self.calls = []

    def transcribe(self, audio, **options):
        self.calls.append(options)

        def generate():
            if self.fail_with is not None:
                raise self.fail_with
            yield from self.segments

        return generate(), None


def hello_segments():
    words = [FakeWord(0.0, 0.4, " Um,"), FakeWord(0.5, 0.9, " hello"), FakeWord(3.2, 3.6, " there.")]
    return [FakeSegment(0.0, 3.6, " Um, hello there.", words)]
