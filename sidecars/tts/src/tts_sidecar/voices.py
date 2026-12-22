"""Installed Piper voices: `<id>.onnx` plus `<id>.onnx.json` in one folder.

As in open-language's `PiperVoiceInstallation`, a voice counts only when both files are present.
"""

import json
import re
from pathlib import Path
from typing import Any

_VOICE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$")


def valid_voice_id(voice_id: str) -> bool:
    """A plain file name: no folders, no `..`, so a request never reads outside the voices folder."""
    return bool(_VOICE_ID.match(voice_id)) and ".." not in voice_id


def voice_files(folder: Path, voice_id: str) -> tuple[Path, Path] | None:
    model, config = folder / f"{voice_id}.onnx", folder / f"{voice_id}.onnx.json"
    return (model, config) if model.is_file() and config.is_file() else None


def _describe(voice_id: str, config: Path) -> dict[str, Any]:
    try:
        data = json.loads(config.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    language = (data.get("language") or {}).get("code") or voice_id.split("-")[0]
    audio = data.get("audio") or {}
    return {"id": voice_id, "language": language, "quality": audio.get("quality"), "sample_rate": audio.get("sample_rate")}


def list_voices(folder: Path) -> list[dict[str, Any]]:
    if not folder.is_dir():
        return []
    ids = sorted(p.name[: -len(".onnx")] for p in folder.glob("*.onnx"))
    return [_describe(i, folder / f"{i}.onnx.json") for i in ids if valid_voice_id(i) and voice_files(folder, i)]
