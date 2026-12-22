"""Preload pip-installed CUDA libraries so CTranslate2 finds them.

Adapted from ~/git/speech-to-text (src/app.py, `_preload_nvidia_libs`). CTranslate2 loads its
CUDA libraries lazily on first inference with dlopen; loading the `nvidia-*-cu12` wheels' .so
files into the process first means dlopen finds them, with no LD_LIBRARY_PATH. A CPU-only
install has no `nvidia` packages and this does nothing.
"""

import ctypes
import os
from collections.abc import Callable, Iterable


def _nvidia_roots() -> list[str]:
    try:
        import nvidia  # noqa: PLC0415 (namespace package from the nvidia-*-cu12 wheels)
    except ImportError:
        return []
    return list(nvidia.__path__)


def _load(path: str) -> None:
    ctypes.cdll.LoadLibrary(path)


def preload_nvidia_libs(roots: Iterable[str] | None = None, load: Callable[[str], None] = _load) -> None:
    """Load every shared library under <nvidia root>/<package>/lib; missing ones are skipped."""
    for root in _nvidia_roots() if roots is None else roots:
        for package in sorted(os.listdir(root)):
            lib_dir = os.path.join(root, package, "lib")
            if not os.path.isdir(lib_dir):
                continue
            for name in sorted(os.listdir(lib_dir)):
                if name.endswith(".so") or ".so." in name:
                    try:
                        load(os.path.join(lib_dir, name))
                    except OSError:
                        pass
